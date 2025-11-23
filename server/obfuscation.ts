import { Response } from 'express';

// Middleware para ofuscar HTML y remover referencias a Replit
export function obfuscateHtmlMiddleware(res: Response, html: string): string {
  // Remover comentarios HTML que puedan revelar información
  let obfuscatedHtml = html.replace(/<!--[\s\S]*?-->/g, '');

  // Remover referencias a Replit
  obfuscatedHtml = obfuscatedHtml.replace(/replit/gi, '');
  obfuscatedHtml = obfuscatedHtml.replace(/x-replit/gi, '');
  
  // Remover atributos data que puedan contener información sensible
  obfuscatedHtml = obfuscatedHtml.replace(/data-replit-.*?["']/g, '"');
  
  // Remover source maps inline
  obfuscatedHtml = obfuscatedHtml.replace(/\/\/#\s*sourceMappingURL=.*?\n/g, '');
  obfuscatedHtml = obfuscatedHtml.replace(/\/\*#\s*sourceMappingURL=.*?\*\//g, '');

  // Minificar el HTML
  obfuscatedHtml = obfuscatedHtml
    .replace(/>\s+</g, '><') // Remover espacios entre tags
    .replace(/\s+/g, ' ') // Collapsar espacios múltiples
    .trim();

  return obfuscatedHtml;
}

// Ofuscar JavaScript línea por línea
export function obfuscateJavaScript(code: string): string {
  // Remover comentarios de desarrollador
  code = code.replace(/\/\/.*$/gm, ''); // Remover comentarios de línea
  code = code.replace(/\/\*[\s\S]*?\*\//g, ''); // Remover comentarios de bloque

  // Remover source maps
  code = code.replace(/\/\/#\s*sourceMappingURL=.*?$/gm, '');

  // Remover debug statements comunes
  code = code.replace(/console\.(log|debug|info)\([^)]*\);?/g, '');

  // Minificar espacios
  code = code
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,:])\s*/g, '$1')
    .trim();

  return code;
}
