from __future__ import annotations
import re

DEMO = re.compile(r'^(?:GV(?:0[1-9]|1[0-7])|K0(?:0[1-9]|10|1[2-8]))$', re.I)

def is_demo(case):
    return bool(DEMO.fullmatch(case.case_code.strip())) or case.verification_status=='SIMULATION'

def status(case):
    return 'SIMULATION' if is_demo(case) else case.verification_status or 'DRAFT'
