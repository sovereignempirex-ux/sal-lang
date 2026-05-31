#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
SAL - Sovereign Application Language
Python wrapper for SAL compiler
"""
import subprocess
import sys
import os

def run():
    if len(sys.argv) < 2:
        print("""
SAL Python Wrapper
Usage:
  python sal.py run <file.sal>    Run a SAL file
  python sal.py build             Build project
  python sal.py dev               Start dev server
  python sal.py init [name]       Create new project
  python sal.py ai <prompt>       Ask AI
  python sal.py color <file>     Show colored code
        """)
        return

    cmd = sys.argv[1]
    args = sys.argv[2:]

    # Find sal binary
    sal_bin = os.path.join(os.path.dirname(__file__), 'bin', 'sal')
    if not os.path.exists(sal_bin):
        sal_bin = 'sal'

    full_cmd = [sal_bin, cmd] + args
    subprocess.run(full_cmd)

if __name__ == '__main__':
    run()
