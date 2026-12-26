import json,sys; sys.path.insert(0,'/opt/arsenal/fabrication')
import plans; d=plans.donnees(); open('/opt/arsenal/fabrication/src/plans.js','w').write('// Généré automatiquement\n/** @type {Record<string, any>} */\nexport const PLANS = '+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n')
print({k:len(v['maj']) for k,v in d.items() if 'maj' in v},d['tour']['cuves'])
