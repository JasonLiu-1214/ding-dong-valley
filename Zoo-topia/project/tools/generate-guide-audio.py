"""Build bundled Vivi guides with the configured Doubao TTS Python client."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--client-dir', type=Path, help='Optional external Doubao synthesize.py client')
parser.add_argument('--env-file', type=Path, default=ROOT / '.env')
parser.add_argument('--starslide', action='store_true', help='Only generate the slide guides')
parser.add_argument('--break', dest='play_break', action='store_true', help='Only generate the rest reminder')
parser.add_argument('--dry-run', action='store_true', help='List missing prompts without calling the API')
args = parser.parse_args()
if args.client_dir:
    sys.path.insert(0, str(args.client_dir.resolve()))
    from synthesize import synthesize, load_config
else:
    from doubao_tts import synthesize, load_config

config = load_config(args.env_file)
if not args.dry_run and not config.get('DOUBAO_API_KEY'):
    sys.exit('Missing DOUBAO_API_KEY')
style = json.dumps({'context_texts':['你正在和身边的小朋友一起玩游戏。像队友一样，自然开口，轻快清楚，短停顿，轻轻强调要点的东西。']}, ensure_ascii=False)
settings = {'speaker':'zh_female_vv_uranus_bigtts', 'audio_params':{'format':'mp3','sample_rate':24000,'bit_rate':64000,'speech_rate':0}, 'additions':style}
if args.starslide and args.play_break:
    parser.error('Choose either --starslide or --break')
lines = json.loads(subprocess.check_output(['node', 'tools/guide-script.mjs'] + (['--starslide'] if args.starslide else ['--break'] if args.play_break else []), cwd=ROOT))
out = ROOT / 'public/audio/guide'
receipts = ROOT / 'output/guide-generation'
manifest_path = ROOT / 'src/guide-recordings.json'
existing = json.loads(manifest_path.read_text(encoding='utf-8'))
# Shipped recordings have no local receipts: reuse them instead of charging again.
cached = {spoken:existing[text] for text,spoken in lines.items()
          if text in existing and (out / existing[text]).is_file() and (out / existing[text]).stat().st_size > 0}
if args.dry_run:
    missing = list(dict.fromkeys(spoken for spoken in lines.values() if spoken not in cached))
    print(json.dumps({'reused':len(cached), 'missing':missing}, ensure_ascii=False, indent=2))
    sys.exit(0)
for directory in [out, receipts]:
    directory.mkdir(parents=True, exist_ok=True)

def atomic(path, data):
    temp = path.with_name(path.name + '-' + uuid4().hex + '.tmp')
    temp.write_bytes(data)
    temp.replace(path)

def generate(line):
    if line in cached:
        return cached[line]
    params = {**settings, 'text':line}
    key = sha256(json.dumps(params, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:20]
    mp3 = out / (key + '.mp3')
    receipt = receipts / (key + '.json')
    if mp3.exists() and receipt.exists():
        if sha256(mp3.read_bytes()).hexdigest() != json.loads(receipt.read_text())['sha256']:
            raise ValueError('Unexpected audio hash: ' + key)
        return mp3.name
    # The selected audition is also the first prompt in the pond activity.
    audition = ROOT / 'output/voice-auditions/vivi'
    if audition.with_suffix('.json').is_file() and json.loads(audition.with_suffix('.json').read_text())['request'] == params:
        data = audition.with_suffix('.mp3').read_bytes()
        record = json.loads(audition.with_suffix('.json').read_text())
        if sha256(data).hexdigest() != record['sha256']:
            raise ValueError('Unexpected audition hash')
    else:
        lock = receipts / (key + '.pending')
        with lock.open('x') as stream:
            stream.write(line)
        try:
            data, result = synthesize(params, config, 75)
        except RuntimeError as exc:
            if 'HTTP 429' in str(exc):
                lock.unlink()
            raise
        record = {'request':params, 'request_id':result['request_id'], 'sha256':sha256(data).hexdigest()}
    atomic(mp3, data)
    record['resource_id'] = config.get('DOUBAO_TTS_RESOURCE_ID', 'seed-tts-2.0')
    atomic(receipt, json.dumps(record, ensure_ascii=False).encode())
    (receipts / (key + '.pending')).unlink(missing_ok=True)
    return mp3.name

unique = list(dict.fromkeys(lines.values()))
with ThreadPoolExecutor(max_workers=4) as pool:
    files = dict(zip(unique, pool.map(generate, unique)))
manifest = {**existing, **{text:files[spoken] for text,spoken in lines.items()}}
atomic(manifest_path, (json.dumps(manifest, ensure_ascii=False, indent=2)+'\n').encode())
print(f'{len(lines)} selected prompts, {len(cached)} reused recordings, {len(manifest)} total prompts.')
