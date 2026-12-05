# -*- coding: utf-8 -*-
"""lib/rules.js 를 단일 원본으로 읽어 파이썬 빌드에서 쓴다."""
import json, os, subprocess
_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_js = ("import('" + os.path.join(_ROOT, 'lib', 'rules.js') + "').then(m=>process.stdout.write(JSON.stringify("
       "{POINTS:m.POINTS,LEVELS:m.LEVELS,BADGES:m.BADGES,BOARDS:m.BOARDS,MEMBER_TYPES:m.MEMBER_TYPES})))")
_d = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', _js]))
POINTS = _d['POINTS']; LEVELS = _d['LEVELS']; BOARDS = _d['BOARDS']; MEMBER_TYPES = _d['MEMBER_TYPES']
BADGES = [dict(b, emoji=b['icon']) for b in _d['BADGES']]
