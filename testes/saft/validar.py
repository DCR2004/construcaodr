# Valida um SAF-T (PT) com o esquema oficial da Autoridade Tributária (XSD 1.1, com «assert»). Precisa de: pip install xmlschema
import sys, xmlschema
s = xmlschema.XMLSchema11(sys.argv[1]); m = [str(e.reason) + ' @ ' + str(e.path) for f in sys.argv[2:] for e in s.iter_errors(f)]
print('\n'.join(m[:20]) or 'válido'); sys.exit(1 if m else 0)
