"""Makes crackers.txt for data/t17-crackers.js from the data set Cracker of the R package Ecdat.  python3 tools/pack-crackers.py Cracker.rda crackers.txt   (needs: pip install rdata)"""
import rdata,warnings,sys;warnings.filterwarnings('ignore')
d=rdata.read_rda(sys.argv[1])['Cracker'];d.columns=[str(c) for c in d.columns]
m={'nabisco':'N','private':'P','sunshine':'S','kleebler':'K'}
open(sys.argv[2],'w').write('\n'.join(''.join(m[str(x)] for x in g['choice']) for _,g in d.groupby('id',sort=True))+'\n')
