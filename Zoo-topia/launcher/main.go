package main

import (
	"flag"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"
)

func main() {
	noBrowser := flag.Bool("no-browser", false, "print the URL without opening the browser")
	flag.Parse()
	exe, err := os.Executable()
	if err != nil {
		log.Fatal(err)
	}
	base := filepath.Dir(exe)
	if filepath.Base(base) == "launcher" {
		base = filepath.Dir(base)
	}
	game := os.DirFS(filepath.Join(base, "game"))
	if _, err := os.Stat(filepath.Join(base, "game", "index.html")); err != nil {
		log.Fatal("Please extract the entire ZIP before starting Ding-Dong Valley.")
	}
	listener, err := net.Listen("tcp4", "127.0.0.1:18427")
	if err != nil {
		listener, err = net.Listen("tcp4", "127.0.0.1:0")
	}
	if err != nil {
		log.Fatal(err)
	}
	url := "http://" + listener.Addr().String() + "/"
	fmt.Println("风铃谷 | Ding-Dong Valley\n" + url + "\nKeep this window open while playing. Press Ctrl+C to quit.")
	if !*noBrowser {
		var cmd *exec.Cmd
		switch runtime.GOOS {
		case "windows":
			cmd = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url)
		case "darwin":
			cmd = exec.Command("open", url)
		default:
			cmd = exec.Command("xdg-open", url)
		}
		go func() {
			if err := cmd.Run(); err != nil {
				fmt.Println("Open the address above in your browser.")
			}
		}()
	}
	server := http.Server{Handler: http.FileServerFS(game), ReadHeaderTimeout: 5 * time.Second}
	log.Fatal(server.Serve(listener))
}
