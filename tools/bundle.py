#!/usr/bin/env python3
"""Собирает игру из файлов в один HTML: dist/maly-mir.html.

Нужно для Artifact и для случаев, когда удобнее один файл.
Запуск из корня проекта:  python3 tools/bundle.py
С ключом --artifact убирает обёртку <html>/<head>/<body>, как требует Artifact.
"""
import re, sys, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text(encoding='utf8')

# стили
html = re.sub(r'<link rel="stylesheet" href="css/style.css">',
              lambda m: '<style>\n' + (root / 'css/style.css').read_text(encoding='utf8') + '</style>', html)

# свои скрипты (внешние с https не трогаем)
def inline(m):
    return '<script>\n' + (root / m.group(1)).read_text(encoding='utf8') + '</script>'
html = re.sub(r'<script src="(js/[^"]+)"></script>', inline, html)

if '--artifact' in sys.argv:
    head = re.search(r'<head>(.*?)</head>', html, re.S).group(1)
    head = re.sub(r'<meta charset[^>]*>\s*|<meta name="viewport"[^>]*>\s*', '', head)
    body = re.search(r'<body>(.*?)</body>', html, re.S).group(1)
    html = head.strip() + '\n' + body.strip() + '\n'

out = root / 'dist'
out.mkdir(exist_ok=True)
name = 'maly-mir.artifact.html' if '--artifact' in sys.argv else 'maly-mir.html'
(out / name).write_text(html, encoding='utf8')
print('готово: dist/' + name, len(html.splitlines()), 'строк')
