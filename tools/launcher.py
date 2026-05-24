#!/usr/bin/env python3
"""生日快乐蛋糕 · 一键启动（支持按好友单独打包）"""
import argparse
import json
import os
import socket
import sys
import threading
import time
import webbrowser
from http.server import HTTPServer, SimpleHTTPRequestHandler


def base_dir():
    if getattr(sys, "frozen", False):
        return sys._MEIPASS
    return os.path.abspath(os.path.join(os.path.dirname(__file__), os.pardir))


def load_app_config(root):
    path = os.path.join(root, "birthday-app.json")
    if not os.path.isfile(path):
        return {}
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except (OSError, json.JSONDecodeError):
        return {}


def free_port(start=8080, end=8095):
    for port in range(start, end + 1):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    return start


def wait_server(port, timeout=8.0):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=0.2):
                return True
        except OSError:
            time.sleep(0.15)
    return False


def parse_args():
    p = argparse.ArgumentParser(add_help=False)
    p.add_argument("--page", default=None)
    return p.parse_args()


def main():
    args = parse_args()
    root = base_dir()
    os.chdir(root)
    cfg = load_app_config(root)

    start_page = args.page or cfg.get("startPage") or "index.html"
    if cfg.get("standalone") and "?" not in start_page:
        start_page = f"{start_page}?standalone=1"

    port = free_port()
    url = f"http://127.0.0.1:{port}/{start_page}"

    title = cfg.get("exeTitle") or "生日快乐蛋糕"
    friend = cfg.get("friendName") or ""
    emoji = cfg.get("emoji") or "🎂"

    class QuietHandler(SimpleHTTPRequestHandler):
        def log_message(self, fmt, *args):
            pass

    httpd = HTTPServer(("127.0.0.1", port), QuietHandler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()

    if wait_server(port):
        webbrowser.open(url)

    print()
    print("=" * 42)
    print(f"       {emoji} {title}")
    print("=" * 42)
    print()
    print(f"  浏览器地址：{url}")
    if not wait_server(port):
        print("  （服务启动较慢，请手动复制地址到浏览器）")
    print()
    if friend:
        print(f"  献给：{friend}")
    print("  拖动旋转 · 按住「吹蜡烛」互动")
    print("  关闭本窗口 = 结束程序。")
    print()
    try:
        input("  按回车键退出…")
    except (KeyboardInterrupt, EOFError):
        pass
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
