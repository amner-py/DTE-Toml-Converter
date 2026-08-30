const NS = 'http://www.sat.gob.gt/dte/fel/0.2.0';

const get = (parent, tag) =>
  parent ? parent.getElementsByTagNameNS(NS, tag)[0] : undefined;

const text = (parent, tag) => get(parent, tag)?.textContent?.trim() ?? '';

const attr = (el, name) => el?.getAttribute(name) ?? '';

const toFloat = (value) => {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
};

const toInt = (value) => {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : 0;
};

export function parseXML(xmlString, filename) {
  const domParser = new DOMParser();
  const xmlDoc = domParser.parseFromString(xmlString, 'text/xml');

  const parserError = xmlDoc.getElementsByTagName('parsererror')[0];
  if (parserError) {
    throw new Error(`XML inválido en "${filename}": ${parserError.textContent.trim()}`);
  }

  const root = xmlDoc.documentElement;

  const datosGenerales = get(root, 'DatosGenerales');
  const certificacion = get(root, 'Certificacion');
  const numeroAutorizacionEl = get(certificacion, 'NumeroAutorizacion');
  const emisorEl = get(root, 'Emisor');
  const direccionEmisorEl = get(root, 'DireccionEmisor');
  const receptorEl = get(root, 'Receptor');
  const direccionReceptorEl = get(root, 'DireccionReceptor');
  const itemsEl = get(root, 'Items');
  const totalImpuestoEl = get(root, 'TotalImpuesto');

  if (!datosGenerales || !emisorEl || !receptorEl) {
    throw new Error(`No se encontraron los elementos esperados del DTE en "${filename}"`);
  }

  const documento = {
    tipo: attr(datosGenerales, 'Tipo'),
    moneda: attr(datosGenerales, 'CodigoMoneda'),
    fechaEmision: attr(datosGenerales, 'FechaHoraEmision'),
    numeroAutorizacion: numeroAutorizacionEl?.textContent?.trim() ?? '',
    serie: attr(numeroAutorizacionEl, 'Serie'),
    numeroDTE: attr(numeroAutorizacionEl, 'Numero'),
  };

  const emisor = {
    nit: attr(emisorEl, 'NITEmisor'),
    nombreEmisor: attr(emisorEl, 'NombreEmisor'),
    nombreComercial: attr(emisorEl, 'NombreComercial'),
    correo: attr(emisorEl, 'CorreoEmisor'),
    afiliacionIVA: attr(emisorEl, 'AfiliacionIVA'),
    codigoEstablecimiento: attr(emisorEl, 'CodigoEstablecimiento'),
    direccion: text(direccionEmisorEl, 'Direccion'),
    municipio: text(direccionEmisorEl, 'Municipio'),
    departamento: text(direccionEmisorEl, 'Departamento'),
    pais: text(direccionEmisorEl, 'Pais'),
  };

  const receptor = {
    nit: attr(receptorEl, 'IDReceptor'),
    nombre: attr(receptorEl, 'NombreReceptor'),
    correo: attr(receptorEl, 'CorreoReceptor'),
    direccion: text(direccionReceptorEl, 'Direccion'),
    municipio: text(direccionReceptorEl, 'Municipio'),
    departamento: text(direccionReceptorEl, 'Departamento'),
    pais: text(direccionReceptorEl, 'Pais'),
  };

  const itemEls = itemsEl ? itemsEl.getElementsByTagNameNS(NS, 'Item') : [];
  const items = Array.from(itemEls).map((itemEl) => {
    const impuestosEl = get(itemEl, 'Impuestos');
    const impuestoEl = get(impuestosEl, 'Impuesto');

    const bienOServicio = attr(itemEl, 'BienOServicio');

    return {
      numeroLinea: toInt(attr(itemEl, 'NumeroLinea')),
      tipo: bienOServicio === 'S' ? 'Servicio' : 'Bien',
      cantidad: toFloat(text(itemEl, 'Cantidad')),
      descripcion: text(itemEl, 'Descripcion'),
      precioUnitario: toFloat(text(itemEl, 'PrecioUnitario')),
      precio: toFloat(text(itemEl, 'Precio')),
      descuento: toFloat(text(itemEl, 'Descuento')),
      impuestoNombre: text(impuestoEl, 'NombreCorto'),
      montoGravable: toFloat(text(impuestoEl, 'MontoGravable')),
      montoImpuesto: toFloat(text(impuestoEl, 'MontoImpuesto')),
      total: toFloat(text(itemEl, 'Total')),
    };
  });

  const totales = {
    totalIVA: toFloat(attr(totalImpuestoEl, 'TotalMontoImpuesto')),
    granTotal: toFloat(text(root, 'GranTotal')),
  };

  return {
    archivoOrigen: filename,
    documento,
    emisor,
    receptor,
    items,
    totales,
  };
}
