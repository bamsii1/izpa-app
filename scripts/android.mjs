import { existsSync, writeFileSync, readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
if (!existsSync('android')) execSync('npx cap add android', { stdio: 'inherit' })
const root = 'android/app/src/main/java/tr/izmir/halpazar/'
if (!existsSync(root + 'MainActivity.java'))
  throw Error('Paket adı değişmiş. Documents eklentisini MainActivity içinde kaydedin.')
const main = readFileSync(root + 'MainActivity.java', 'utf8')
if (!main.includes('registerPlugin(Documents.class)')) {
  if (!/extends BridgeActivity\s*\{\s*\}/.test(main))
    throw Error('Özel MainActivity dosyanıza registerPlugin(Documents.class) ekleyin.')
  writeFileSync(
    root + 'MainActivity.java',
    main.replace(
      /extends BridgeActivity\s*\{\s*\}/,
      `extends BridgeActivity {
 @Override public void onCreate(android.os.Bundle state){
   registerPlugin(Documents.class);
   super.onCreate(state);
 }
}`,
    ),
  )
}
const java = readFileSync('scripts/Documents.java', 'utf8')
if (existsSync(root + 'Documents.java') && readFileSync(root + 'Documents.java', 'utf8') !== java)
  throw Error('Özel Documents.java dosyanızı kontrol edin.')
writeFileSync(root + 'Documents.java', java)
