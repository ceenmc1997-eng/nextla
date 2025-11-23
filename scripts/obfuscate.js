const fs = require('fs');
const path = require('path');
const JavaScriptObfuscator = require('javascript-obfuscator');

const distPath = path.join(__dirname, '../dist/public');

function obfuscateDir(dirPath) {
  try {
    if (!fs.existsSync(dirPath)) {
      console.log(`📁 Directorio ${dirPath} no existe aún`);
      return;
    }

    const files = fs.readdirSync(dirPath);
    
    files.forEach(file => {
      const filePath = path.join(dirPath, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        obfuscateDir(filePath);
      } else if (file.endsWith('.js') && !file.endsWith('.map')) {
        try {
          console.log(`🔐 Ofuscando: ${file}`);
          
          let code = fs.readFileSync(filePath, 'utf8');
          
          // Ofuscar el código
          const obfuscated = JavaScriptObfuscator.obfuscate(code, {
            compact: true,
            controlFlowFlattening: false,
            deadCodeInjection: false,
            debugProtection: false,
            debugProtectionInterval: false,
            disableConsoleOutput: true,
            identifierNamesGenerator: 'hexadecimal',
            log: false,
            renameGlobals: false,
            rotateStringArray: true,
            selfDefending: false,
            stringArray: true,
            stringArrayThreshold: 0.75,
            unicodeEscapeSequence: false
          });

          fs.writeFileSync(filePath, obfuscated.getObfuscatedCode(), 'utf8');
          
          // Remover source map
          const mapPath = filePath + '.map';
          if (fs.existsSync(mapPath)) {
            fs.unlinkSync(mapPath);
            console.log(`🗑️ Source map removido: ${file}.map`);
          }

          console.log(`✅ Ofuscado exitosamente: ${file}`);
        } catch (err) {
          console.error(`❌ Error ofuscando ${file}:`, err.message);
        }
      }
    });
  } catch (err) {
    console.error(`❌ Error procesando directorio:`, err.message);
  }
}

console.log('🔐 Iniciando ofuscación de código JavaScript...');
obfuscateDir(distPath);
console.log('✅ Ofuscación completada');
