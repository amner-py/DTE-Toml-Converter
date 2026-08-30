const KEY_WIDTH = 23;
const SEPARATOR = '# ' + '-'.repeat(60);

const escapeString = (value) =>
  String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');

const tomlString = (value) => `"${escapeString(value)}"`;

const tomlFloat = (value) => Number(value ?? 0).toFixed(6);

const tomlInt = (value) => String(Math.trunc(Number(value ?? 0)));

const line = (key, value) => `${key.padEnd(KEY_WIDTH)} = ${value}`;

function writeSection(title, fields) {
  const lines = [`[${title}]`];
  for (const [key, value] of fields) {
    lines.push(line(key, value));
  }
  return lines.join('\n');
}

function writeDTE(dte) {
  const { documento, emisor, receptor, items, totales } = dte;
  const parts = [];

  parts.push(`# Archivo origen: ${dte.archivoOrigen}`);
  parts.push('');

  parts.push(
    writeSection('documento', [
      ['tipo', tomlString(documento.tipo)],
      ['moneda', tomlString(documento.moneda)],
      ['fecha_emision', tomlString(documento.fechaEmision)],
      ['numero_autorizacion', tomlString(documento.numeroAutorizacion)],
      ['serie', tomlString(documento.serie)],
      ['numero_dte', tomlString(documento.numeroDTE)],
    ]),
  );
  parts.push('');

  parts.push(
    writeSection('emisor', [
      ['nit', tomlString(emisor.nit)],
      ['nombre_emisor', tomlString(emisor.nombreEmisor)],
      ['nombre_comercial', tomlString(emisor.nombreComercial)],
      ['correo', tomlString(emisor.correo)],
      ['afiliacion_iva', tomlString(emisor.afiliacionIVA)],
      ['codigo_establecimiento', tomlString(emisor.codigoEstablecimiento)],
      ['direccion', tomlString(emisor.direccion)],
      ['municipio', tomlString(emisor.municipio)],
      ['departamento', tomlString(emisor.departamento)],
      ['pais', tomlString(emisor.pais)],
    ]),
  );
  parts.push('');

  parts.push(
    writeSection('receptor', [
      ['nit', tomlString(receptor.nit)],
      ['nombre', tomlString(receptor.nombre)],
      ['correo', tomlString(receptor.correo)],
      ['direccion', tomlString(receptor.direccion)],
      ['municipio', tomlString(receptor.municipio)],
      ['departamento', tomlString(receptor.departamento)],
      ['pais', tomlString(receptor.pais)],
    ]),
  );
  parts.push('');

  for (const item of items) {
    parts.push(
      writeSection('[items]', [
        ['numero_linea', tomlInt(item.numeroLinea)],
        ['tipo', tomlString(item.tipo)],
        ['cantidad', tomlFloat(item.cantidad)],
        ['descripcion', tomlString(item.descripcion)],
        ['precio_unitario', tomlFloat(item.precioUnitario)],
        ['precio', tomlFloat(item.precio)],
        ['descuento', tomlFloat(item.descuento)],
        ['impuesto_nombre', tomlString(item.impuestoNombre)],
        ['monto_gravable', tomlFloat(item.montoGravable)],
        ['monto_impuesto', tomlFloat(item.montoImpuesto)],
        ['total', tomlFloat(item.total)],
      ]),
    );
    parts.push('');
  }

  parts.push(
    writeSection('totales', [
      ['total_iva', tomlFloat(totales.totalIVA)],
      ['gran_total', tomlFloat(totales.granTotal)],
    ]),
  );

  return parts.join('\n');
}

export function buildTOML(dtes) {
  const header = [
    '# Generado por DTE TOML Converter',
    `# Total de documentos: ${dtes.length}`,
    '',
  ].join('\n');

  const body = dtes
    .map((dte) => writeDTE(dte))
    .join(`\n\n${SEPARATOR}\n\n`);

  return `${header}\n${body}\n`;
}
