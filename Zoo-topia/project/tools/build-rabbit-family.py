"""Build the three articulated glTF toys from the measured gouache turnarounds.
Run with Python, Pillow and NumPy. The source drawings stay in design/rabbit-family.
X is measured on the front, depth on the profile, Y is shared by both drawings.
"""
import io
import gzip
import json
import math
import runpy
import struct
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PATTERNS = runpy.run_path(str(Path(__file__).with_name("rabbit-patterns.py")))["PATTERNS"]
OUT = ROOT / "public/rebuilt/rabbit-family"
OUT.mkdir(parents=True, exist_ok=True)
TAU = math.tau


def smooth(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)


def sections(rows, y):
    """Monotone cubic interpolation keeps rounded ends and sculpted cheek lines."""
    a = np.asarray(rows, dtype=float)
    times = a[:, 0]
    slope = np.diff(a[:, 1:], axis=0)/np.diff(times)[:, None]
    m = np.zeros_like(a[:, 1:])
    m[0], m[-1] = slope[0], slope[-1]
    same = slope[:-1]*slope[1:] > 0
    m[1:-1] = np.divide(2*slope[:-1]*slope[1:], slope[:-1]+slope[1:],
                         out=np.zeros_like(slope[:-1]), where=same)
    i = np.clip(np.searchsorted(times, y, side="right")-1, 0, len(times)-2)
    step = times[i+1]-times[i]
    t = np.clip((y-times[i])/step, 0, 1)[..., None]
    v = (1+2*t)*(1-t)**2*a[i, 1:]+t*t*(3-2*t)*a[i+1, 1:]
    v += step[..., None]*t*(1-t)*((1-t)*m[i]-t*m[i+1])
    return np.moveaxis(v, -1, 0)


def sample(img, x, y):
    x = np.clip(x, 0, img.shape[1]-2)
    y = np.clip(y, 0, img.shape[0]-2)
    i, j = x.astype(int), y.astype(int)
    u, v = (x-i)[..., None], (y-j)[..., None]
    return ((1-u)*img[j,i]+u*img[j,i+1])*(1-v)+((1-u)*img[j+1,i]+u*img[j+1,i+1])*v


class Model:
    def __init__(self, name):
        self.name=name
        self.p=PATTERNS[name]
        self.drawing=np.array(Image.open(ROOT/f"design/rabbit-family/{name}.png").convert("RGB"))
        self.atlas=Image.new("RGB",(2048,2048),(160,138,114))
        self.buffer=bytearray()
        self.g=dict(skins=[],asset=dict(version="2.0",generator="Zoo-topia turnaround modeller"),
                    scene=0,scenes=[dict(nodes=[0])],nodes=[],meshes=[],bufferViews=[],accessors=[])
        self.anchors={}
        self.ids={}
        self.add_joint("root", [self.p["cx"],self.p["floor"],self.p["sz"]], None)
        self.x=self.y=self.row=2

    def world(self,x,y,z):
        p=self.p
        return np.stack(np.broadcast_arrays((x-p["cx"])*p["scale"],(p["floor"]-y)*p["scale"],(p["sz"]-z)*p["scale"]),axis=-1)

    def add_joint(self,name,anchor,parent):
        pos=self.world(*anchor);self.anchors[name]=pos
        node=dict(name=name,children=[])
        if parent:
            node["translation"]=(pos-self.anchors[parent]).tolist()
            self.g["nodes"][self.ids[parent]]["children"].append(len(self.g["nodes"]))
        self.ids[name]=len(self.g["nodes"]);self.g["nodes"].append(node)

    def buffer_view(self,data,target=None):
        while len(self.buffer)%4:self.buffer.append(0)
        view=dict(buffer=0,byteOffset=len(self.buffer),byteLength=len(data))
        if target:view["target"]=target
        self.buffer.extend(data);self.g["bufferViews"].append(view)
        return len(self.g["bufferViews"])-1

    def accessor(self,arr,size,indices=False,position=False,joints=False):
        arr=np.ascontiguousarray(arr,dtype="<u2" if indices or joints else "<f4").reshape(-1,size)
        acc=dict(bufferView=self.buffer_view(arr.tobytes(),34963 if indices else 34962),
                 componentType=5123 if indices or joints else 5126,count=len(arr),type={1:"SCALAR",2:"VEC2",3:"VEC3",4:"VEC4",16:"MAT4"}[size])
        if position:acc.update(min=arr.min(axis=0).tolist(),max=arr.max(axis=0).tolist())
        self.g["accessors"].append(acc);return len(self.g["accessors"])-1

    def mesh(self,name,parent,xyz,uv,detail_uv,indices,material,smooth_ring=False,cols=0,skin=None):
        vertices=xyz.reshape(-1,3)-self.anchors[parent]
        indices=np.asarray(indices).reshape(-1,3)
        normals=np.zeros_like(vertices)
        tri=np.cross(vertices[indices[:,1]]-vertices[indices[:,0]],vertices[indices[:,2]]-vertices[indices[:,0]])
        for corner in range(3):np.add.at(normals,indices[:,corner],tri)
        if smooth_ring:
            rings=normals.reshape(-1,cols+1,3)
            ends=rings[:,0]+rings[:,-1];rings[:,0]=ends;rings[:,-1]=ends
        normals/=np.maximum(1e-12,np.linalg.norm(normals,axis=-1,keepdims=True))
        attributes=dict(POSITION=self.accessor(vertices,3,position=True),NORMAL=self.accessor(normals,3),
                        TEXCOORD_0=self.accessor(uv,2),TEXCOORD_1=self.accessor(detail_uv,2))
        skin_id=None
        if skin:
            joint_names,weights=skin
            ids=np.broadcast_to(np.arange(4),weights.shape).copy()
            ids[:,3]=len(joint_names)-1
            attributes["JOINTS_0"]=self.accessor(ids,4,joints=True)
            attributes["WEIGHTS_0"]=self.accessor(weights,4)
            mats=[]
            for bone in joint_names:
                m=np.eye(4);m[:3,3]=-self.anchors[bone];mats.append(m.T)
            skin_id=len(self.g["skins"])
            self.g["skins"].append(dict(joints=[self.ids[j] for j in joint_names],
                inverseBindMatrices=self.accessor(mats,16),skeleton=self.ids[joint_names[0]]))
        prim=dict(attributes=attributes,indices=self.accessor(indices,1,True),material=material)
        n=len(self.g["meshes"]);self.g["meshes"].append(dict(name=name,primitives=[prim]))
        self.g["nodes"][self.ids[parent]]["children"].append(len(self.g["nodes"]))
        node=dict(name=name,mesh=n)
        if skin_id is not None:node["skin"]=skin_id
        self.g["nodes"].append(node)

    def tile(self,w,h,paint):
        if self.x+w+4>2048:self.x=2;self.y+=self.row+4;self.row=0
        if self.y+h+2>2048:raise ValueError("atlas overflow")
        x,y=self.x,self.y;self.x+=w+4;self.row=max(self.row,h)
        u,v=np.meshgrid(np.linspace(0,1,w),np.linspace(0,1,h))
        pixels=np.clip(paint(u,v),0,255).astype("uint8")
        self.atlas.paste(Image.fromarray(np.pad(pixels,((2,2),(2,2),(0,0)),mode="edge")),(x-2,y-2))
        return lambda u,v: np.stack(((x+.5+u*(w-1))/2048,(y+.5+v*(h-1))/2048),axis=-1)

    def surface(self,key,rows,u,v):
        a=(u-.5)*TAU;sn,cs=np.sin(a),np.cos(a)
        y=rows[0][0]+(rows[-1][0]-rows[0][0])*v
        if key=="helmet":
            rim=164 if self.name=="father" else 199
            y-=v**2*(rows[-1][0]-rim)*np.maximum(cs,0)**1.6
        left,right,near,far=sections(rows,y)
        x=(left+right)*.5+sn*(right-left)*.5
        z=(near+far)*.5-cs*(far-near)*.5
        if key=="head":
            nx,ny=self.p["nose"]; scale=(right-left)*0+(.89 if self.name=="mother" else 1)
            nose=13*np.exp(-((x-nx)/(14*scale))**2-((y-ny)/(10*scale))**2)
            pads=11*np.exp(-((abs(x-nx)-18)/(17*scale))**2-((y-ny-14)/(15*scale))**2)
            z-=(nose+pads)*np.maximum(cs,0)**2
            z+=self.orbit(x,y)*np.maximum(cs,0)**2
        if key=="torso":
            if self.name=="child":
                z+=1.8*np.cos(14*a)*smooth((y-535)/110)
                x+=2.3*sn*np.cos(14*a)*smooth((y-535)/110)
            elif self.name=="father":
                z-=3*np.exp(-((x-350)/7)**2)*np.maximum(cs,0)**4
        return x,y,z,cs

    def pigment(self,key,rows,u,v):
        x,y,z,c=self.surface(key,rows,u,v);p=self.p
        L,R,N,F=sections(rows,y)
        # Keep sampling half a brush-width inside each silhouette.
        x=np.clip(x,L+np.minimum(2.5,(R-L)*.18),R-np.minimum(2.5,(R-L)*.18))
        z=np.clip(z,N+2,F-2)
        front=sample(self.drawing,x,y)
        rear=sample(self.drawing,p["back"]-(x-p["cx"]),y)
        side=sample(self.drawing,z,y)
        if key=="satchelLeather":front=rear
        if key=="head":
            for ex,ey,rx,ry in p["eyes"]:
                mask=smooth((1.32-np.sqrt(((x-ex)/rx)**2+((y-ey)/ry)**2))/.26)
                clean=sample(self.drawing,p["cx"]+7*np.sin(x*.17),y-4+3*np.cos(x*.12))
                # The nose bridge between the eyes is uninterrupted fur.
                front=front*(1-mask[...,None])+clean*mask[...,None]
            ex,ey,rx,ry=p["eyes"][0]
            profile_eye={"child":790,"mother":676,"father":804}[self.name]
            mask=smooth((1.52-np.sqrt(((z-profile_eye)/(rx*.85))**2+((y-ey)/ry)**2))/.4)
            clear=sample(self.drawing,profile_eye+rx*1.5+3*np.sin(z*.2),y)
            side=side*(1-mask[...,None])+clear*mask[...,None]
        # Where the arm or backpack hides the side of a garment in the drawing,
        # wrap the flanks of its front and rear instead of transferring the occluder.
        sideAmount=1-smooth((abs(c)-.15)/.50)
        if key=="torso":sideAmount*=.0
        if key in ("earL","earR"):sideAmount*=.22
        frontRear=smooth((c+.33)/.66)[...,None]
        base=frontRear*front+(1-frontRear)*rear
        col=base*(1-sideAmount[...,None])+side*sideAmount[...,None]
        # White paper can occur behind an occluded shoulder or around a bent ear.
        # Replace it with a nearby interior pigment from the same piece.
        mid=sample(self.drawing,L*.35+R*.65,y)
        bad=smooth((col.min(axis=-1)-238)/13)
        col=col*(1-bad[...,None])+mid*bad[...,None]
        if key=="leg":
            if self.name=="father":
                # The hand in the profile drawing occludes the navy trousers.
                bad=smooth((col[...,0]-col[...,2]-9)/15)*(1-smooth((y-747)/15))
            elif self.name=="mother":
                bad=smooth((col[...,0]-col[...,1]-12)/15)*(1-smooth((y-824)/16))
            else:bad=np.zeros_like(y)
            col=col*(1-bad[...,None])+mid*bad[...,None]
        if key in ("arm","leg"):
            # Use the visible outer limb as the fabric swatch at an occlusion.
            # In the profile view the far limb lies behind the near one.
            if key=="arm":
                anchors={"mother":[(399,332),(445,355),(515,374),(580,393),(635,413),(672,417)],
                         "father":[(351,450),(410,482),(490,515),(557,529),(605,539),(645,544)],
                         "child":[(463,415),(505,430),(545,432),(583,454),(625,469),(647,474)]}
                ay,ax=zip(*anchors[self.name])
                sx=np.interp(y,ay,ax)
                dark_cloth={"mother":593,"father":572,"child":0}[self.name]
                bad=np.maximum(smooth((col.max(axis=-1)-202)/42), smooth((col.min(axis=-1)-164)/42))*smooth((dark_cloth-y)/15)
            else:
                sx=np.clip((L+R)*.5,1,self.drawing.shape[1]-2)
                if self.name=="father":
                    bad=np.maximum(smooth((col.max(axis=-1)-148)/48),smooth((col.min(axis=-1)-113)/73))
                elif self.name=="mother":
                    bad=smooth((col.min(axis=-1)-150)/60)*smooth((832-y)/18)
                else:bad=np.zeros_like(y)
            swatch=sample(self.drawing,sx+2.5*np.sin(x*.18),np.clip(y,rows[0][0]+4,rows[-1][0]-5))
            col=col*(1-bad[...,None])+swatch*bad[...,None]
        if key=="arm" and self.name=="child":
            # The profile drawing overlaps the pinafore and satchel here.
            # Resample ivory pile for these occluded inner forearms and cuffs.
            contaminant=np.maximum(smooth((col[...,0]-col[...,1]-20)/25),
                                   smooth((col[...,0]-col[...,2]-40)/39))
            hide=sample(self.drawing,287+12*np.sin(x*.13),296+9*np.cos(y*.14))
            col=col*(1-contaminant[...,None])+hide*contaminant[...,None]
        return col

    def part(self,key,rows,joint,mat=0,w=328,h=160,bones=None):
        tint=self.tile(w,h,lambda u,v:self.pigment(key,rows,u,v))
        cols,levels=(88,54) if key in ("head","torso","helmet") else (48,58) if bones else (44,32)
        u,v=np.meshgrid(np.linspace(0,1,cols+1),np.linspace(0,1,levels+1))
        x,y,z,_=self.surface(key,rows,u,v)
        if key == "arm":
            # Sew the sleeve's first rings into the bodice, then restore the
            # measured silhouette before the elbow. The seam follows the torso.
            seam = 1 - smooth((y - rows[0][0]) / 48)
            left, right, front, back = sections(self.p["torso"], y)
            on_left = np.mean(x) < self.p["cx"]
            anchor_x = left + 19 if on_left else right - 19
            arm_left, arm_right, _, _ = sections(rows, y)
            x += seam * (anchor_x - (arm_left + arm_right) * .5)
            z += seam * ((front + back) * .5 - z) * .48
        xyz=self.world(x,y,z);indices=self.grid(cols,levels)
        # Solid end caps, especially important under a raised arm and at the skirt hem.
        for k in range(1,cols-1):
            indices.extend([[0,k,k+1],[levels*(cols+1),levels*(cols+1)+k+1,levels*(cols+1)+k]])
        skin=None
        if bones:
            names,pivots=bones
            yy=y.ravel();a,b=pivots
            first=smooth((yy-a+29)/58);second=smooth((yy-b+17)/34)
            weights=np.stack([1-first,first-second,second,np.zeros_like(first)],axis=-1)
            if key == "arm":
                torso_weight = 1 - smooth((yy - rows[0][0] - 6) / 40)
                weights[:, :3] *= (1 - torso_weight[:, None])
                weights[:, 3] = torso_weight
                names = [*names, "root"]
            skin=(names,weights)
        self.mesh(key,joint,xyz,tint(u,v),np.stack([u*2.7,v*1.45],axis=-1),indices,mat,True,cols,skin)

    @staticmethod
    def grid(cols,rows):
        ix=[]
        for j in range(rows):
            for i in range(cols):
                a=j*(cols+1)+i;b=a+cols+1
                ix.extend([[a,b,a+1],[a+1,b,b+1]])
        return ix

    def orbit(self,x,y):
        p=self.p
        profile={"child":790,"mother":676,"father":804}[self.name]
        depth=np.zeros_like(y,dtype=float)
        for ex,ey,rx,ry in p["eyes"]:
            base=self.front_depth(p["head"],np.array(ex),np.array(ey))
            l,r,_,_=sections(p["head"],np.array(ey))
            cosine2=1-((2*ex-l-r)/(r-l))**2
            depth+=(profile-base)/cosine2*np.exp(-((x-ex)/(rx*1.85))**2-((y-ey)/(ry*1.45))**2)
        return depth

    def front_depth(self,rows,x,y):
        left,right,near,far=sections(rows,y)
        sine=np.clip((2*x-left-right)/np.maximum(1,right-left),-.999,.999)
        return (near+far)*.5-np.sqrt(1-sine*sine)*(far-near)*.5

    def eye(self,i):
        p=self.p;ex,ey,rx,ry=p["eyes"][i]
        rx*=1.28;ry*=1.24
        def pos(u,v):
            a=u*TAU;r=v
            x=ex+np.cos(a)*rx*r;y=ey-np.sin(a)*ry*r
            l,right,_,_=sections(p["head"],y)
            cosine2=np.clip(1-((2*x-l-right)/(right-l))**2,0,1)
            z=self.front_depth(p["head"],x,y)+self.orbit(x,y)*cosine2-1.3-3.1*(1-r*r)
            return x,y,z
        tile=self.tile(192,64,lambda u,v:sample(self.drawing,*pos(u,v)[:2]))
        u,v=np.meshgrid(np.linspace(0,1,49),np.linspace(.0001,1,15))
        x,y,z=pos(u,v);joint=f"lid{i}"
        self.add_joint(joint,(ex,ey,{"child":790,"mother":676,"father":804}[self.name]), "head")
        self.mesh("eye",joint,self.world(x,y,z),tile(u,v),np.stack([u,v],axis=-1),self.grid(48,14),2)

    def applique(self,name,parent,base,center,width,height,angle,depth,front=True):
        """Closed lenticular relief sampled from the drawing. Its back follows the curved cloth."""
        cx,cy=center
        def coords(u,v):
            a=(u-.5)*TAU;phi=v*np.pi
            xx=np.sin(phi)*np.sin(a)*width;yy=np.cos(phi)*height
            ca,sa=math.cos(angle),math.sin(angle)
            x=cx+ca*xx+sa*yy;y=cy+sa*xx-ca*yy
            surf=self.front_depth(base,x,y)
            if not front:
                _,_,near,far=sections(base,y);surf=near+far-surf
            z=surf-(1 if front else -1)*depth*(.04+.96*np.cos(a)*np.sin(phi))
            return x,y,z
        def paint(u,v):
            x,y,_=coords(u,v)
            return sample(self.drawing,x if front else self.p["back"]-(x-self.p["cx"]),y)
        tile=self.tile(156,92,paint)
        u,v=np.meshgrid(np.linspace(0,1,45),np.linspace(.001,.999,21));x,y,z=coords(u,v)
        indices=self.grid(44,20)
        if not front:indices=np.flip(indices,axis=1)
        self.mesh(name,parent,self.world(x,y,z),tile(u,v),np.stack([u,v],axis=-1),indices,1,True,44)

    def lace(self):
        p=self.p
        def coords(u,v):
            a=(u-.5)*TAU
            wave=(1+np.cos(28*a))/2
            y=712+v*(23+12*wave)
            l,r,n,f=sections(p["torso"],np.ones_like(u)*706)
            fold=1.018-.035*v+.009*np.cos(14*a)
            return ((l+r)/2+np.sin(a)*(r-l)*.5*fold,y,(n+f)/2-np.cos(a)*(f-n)*.5*fold)
        def paint(u,v):
            phase=(u*28)%1
            return sample(self.drawing,290+23*phase,737+8*v)*.82+np.array([255,242,219])*.18
        tile=self.tile(564,44,paint)
        u,v=np.meshgrid(np.linspace(0,1,225),np.linspace(0,1,7))
        x,y,z=coords(u,v)
        self.mesh("scalloped-eyelet-hem","root",self.world(x,y,z),tile(u,v),np.stack([u*12,v],axis=-1),
                  self.grid(224,6),1,True,224)

    def helmet_brim(self):
        def coords(u,v):
            t=2*u-1
            x=259+94*t
            y=200+38*t*t+v*8
            z=self.front_depth(self.p["helmet"],x,y)-(4+18*v)*(1-.82*t*t)
            return x,y,z
        tile=self.tile(272,46,lambda u,v:sample(self.drawing,259+(u*2-1)*87,
                                            201+34*(2*u-1)**2+v*8))
        u,v=np.meshgrid(np.linspace(0,1,57),np.linspace(0,1,9));x,y,z=coords(u,v)
        self.mesh("ivory-brim","head",self.world(x,y,z),tile(u,v),np.stack([u,v],axis=-1),self.grid(56,8),1)

    def details(self):
        p=self.p
        if self.name=="child":
            # The hairclip straddles the root of the swept ear; project the two
            # felt leaves onto the head/ear junction, above the painted fringe.
            self.applique("felt-leaf-inner","head",p["head"],(374,206),18,29,-.48,13)
            self.applique("felt-leaf-outer","head",p["head"],(409,215),18,30,.99,14)
            self.applique("wooden-clip-button","head",p["head"],(391,229),18,18,.0,19)
            for xy in [(268,521),(376,520)]:
                self.applique("pinafore-button","root",p["torso"],xy,16,16,0,5)
            self.applique("carrot-embroidery","root",p["torso"],(321,643),12,22,.67,3)
            self.applique("forelock","head",p["head"],(321,252),20,33,-.48,6)
            self.lace()
            self.add_joint("satchel",(320,490,937),"root")
            bag=[(469,294,349,906,943),(480,275,367,914,963),(495,263,378,918,982),
                 (524,258,381,922,993),(576,261,379,926,997),(605,268,371,927,984),(618,285,354,924,967)]
            self.part("satchelLeather",bag,"satchel",1,400,172)
        elif self.name=="mother":
            self.helmet_brim()
            for i in range(9):
                a=i*TAU/9
                self.applique("daisy-petal","root",p["torso"],(313+13*math.sin(a),422-13*math.cos(a)),5.0,10,a,5)
            self.applique("daisy-center","root",p["torso"],(313,422),8,8,0,7)
            for xy in [(297,459),(301,508),(305,554)]:
                self.applique("cardigan-button","root",p["torso"],xy,9.2,10,0,4)
            self.add_joint("cottonTail",(259,595,829),"root")
            self.applique("cotton-pom","cottonTail",p["torso"],(259,606),24,26,0,25,False)
        else:
            self.applique("zip-pull","root",p["torso"],(353,393),6,14,0,4.5)
            for x in [325,380]:
                self.applique("collar-snap","root",p["torso"],(x,356),6,6,0,3)

    def build(self):
        p=self.p;self.add_joint("head",p["headPivot"],"root")
        self.part("head",p["head"],"head",0,696,344)
        for i in range(2):self.eye(i)
        if "helmet" in p:self.part("helmet",p["helmet"],"head",1,512,150)
        for i,k in enumerate(["earL","earR"]):
            self.add_joint(k,p["earPivots"][i],"head")
            self.part(k,p[k],k,0,264,224)
        self.part("torso",p["torso"],"root",1,664,360)
        for i,sign in enumerate([-1,1]):
            for k,parent in [("arm","root"),("elbow",f"arm{i}"),("hand",f"elbow{i}"),
                             ("hip","root"),("knee",f"hip{i}"),("foot",f"knee{i}")]:
                x,y,z=p[k];self.add_joint(k+str(i),(p["cx"]+sign*(x-p["cx"]),y,z),parent)
            # One weighted surface crosses each elbow and knee, keeping the silhouette
            # and the knit stitches continuous when a parent turns the handlebars.
            for key,segments,names,middle,end in [
                ("arm",["upper","lower"],["arm","elbow","hand"],p["elbow"][1],p["hand"][1]),
                ("leg",["thigh","shin","paw"],["hip","knee","foot"],p["knee"][1],p["foot"][1])]:
                rows=[]
                for j,segment in enumerate(segments):
                    seam=(p[segment][0][0]+rows[-1][0])*.5 if rows else 0
                    rows=[r for r in rows if r[0]<seam]+[r for r in p[segment] if r[0]>=seam]
                if key=="arm":
                    y,l,r,n,f=rows[-1];cx=(l+r)/2;cz=(n+f)/2
                    rows.append((y+4,cx-2,cx+2,cz-3,cz+3))
                if sign<0:rows=[(y,2*p["cx"]-r,2*p["cx"]-l,n,f) for y,l,r,n,f in rows]
                self.part(key,rows,"root",0 if self.name=="child" and key=="leg" else 1,400,280,
                    ([n+str(i) for n in names],[middle,end]))
        self.details()
        image=io.BytesIO();self.atlas.save(image,"JPEG",quality=91,optimize=True,subsampling=0)
        self.g.update(images=[dict(bufferView=self.buffer_view(image.getvalue()),mimeType="image/jpeg")],
                      textures=[dict(source=0)],materials=[dict(name=n,doubleSided=True,pbrMetallicRoughness=dict(
                          baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=r)) for n,r in
                          [("pile",.92),("tailoring",.79),("eyes",.58)]])
        self.g["buffers"]=[dict(byteLength=len(self.buffer))]
        raw=json.dumps(self.g,separators=(",",":")).encode()
        raw+=b" "*((-len(raw))%4);self.buffer+=bytes((-len(self.buffer))%4)
        result=struct.pack("<4sII",b"glTF",2,28+len(raw)+len(self.buffer))+struct.pack("<I4s",len(raw),b"JSON")+raw+struct.pack("<I4s",len(self.buffer),b"BIN\0")+self.buffer
        (OUT/f"{self.name}.glb").write_bytes(result)
        (OUT/f"{self.name}.glb.gz").write_bytes(gzip.compress(result, compresslevel=9, mtime=0))


for character in PATTERNS:
    Model(character).build()
