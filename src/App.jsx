import { useCallback, useRef, useState } from 'react';
import { parseXML } from './parser.js';
import { buildTOML } from './tomlWriter.js';

function formatSize(bytes) {
  const kb = bytes / 1024;
  return `${kb.toFixed(1)} KB`;
}

function UploadIcon() {
  return (
    <svg
      className="w-12 h-12 text-blue-500"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 8.25 12 3.75m0 0L7.5 8.25M12 3.75v12.75"
      />
    </svg>
  );
}

function Spinner() {
  return (
    <svg
      className="animate-spin -ml-1 mr-2 h-5 w-5 text-white"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

export default function App() {
  const [files, setFiles] = useState([]);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState(null);
  const [successCount, setSuccessCount] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  const addFiles = useCallback((fileList) => {
    const incoming = Array.from(fileList);
    const xmlFiles = incoming.filter((f) => f.name.toLowerCase().endsWith('.xml'));
    const rejected = incoming.length - xmlFiles.length;

    if (xmlFiles.length > 0) {
      setFiles((prev) => [...prev, ...xmlFiles]);
      setSuccessCount(0);
    }

    if (rejected > 0) {
      setError(
        `Se ignoraron ${rejected} archivo(s) porque no son .xml. Solo se aceptan archivos XML.`,
      );
    } else {
      setError(null);
    }
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files?.length) {
        addFiles(e.dataTransfer.files);
      }
    },
    [addFiles],
  );

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleInputChange = useCallback(
    (e) => {
      if (e.target.files?.length) {
        addFiles(e.target.files);
      }
      e.target.value = '';
    },
    [addFiles],
  );

  const removeFile = useCallback((index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setSuccessCount(0);
  }, []);

  const clearAll = useCallback(() => {
    setFiles([]);
    setError(null);
    setSuccessCount(0);
  }, []);

  const handleConvert = useCallback(async () => {
    if (files.length === 0) return;

    setConverting(true);
    setError(null);
    setSuccessCount(0);

    const dtes = [];
    const failures = [];

    for (const file of files) {
      try {
        const text = await file.text();
        const dte = parseXML(text, file.name);
        dtes.push(dte);
      } catch (err) {
        failures.push({ name: file.name, message: err.message || String(err) });
      }
    }

    if (dtes.length === 0) {
      setError(
        `No se pudo convertir ningún archivo.\n${failures
          .map((f) => `• ${f.name}: ${f.message}`)
          .join('\n')}`,
      );
      setConverting(false);
      return;
    }

    try {
      const toml = buildTOML(dtes);
      const blob = new Blob([toml], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'facturas.toml';
      a.click();
      URL.revokeObjectURL(url);

      setSuccessCount(dtes.length);

      if (failures.length > 0) {
        setError(
          `${dtes.length} archivo(s) convertidos correctamente. Fallaron ${failures.length}:\n${failures
            .map((f) => `• ${f.name}: ${f.message}`)
            .join('\n')}`,
        );
      }
    } catch (err) {
      setError(`Error al generar el archivo TOML: ${err.message || String(err)}`);
    } finally {
      setConverting(false);
    }
  }, [files]);

  return (
    <div className="min-h-screen bg-gray-100 flex items-start sm:items-center justify-center px-4 py-8">
      <div className="w-full max-w-[640px] bg-white rounded-2xl shadow-sm p-6 sm:p-10 space-y-6">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-semibold text-gray-900">DTE TOML Converter</h1>
          <p className="text-sm text-gray-500">
            Convierte tus XML de DTE (SAT Guatemala) a TOML, directo en el navegador.
          </p>
        </div>

        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
            isDragging
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-300 bg-gray-50 hover:border-blue-400 hover:bg-blue-50/50'
          }`}
          onClick={() => inputRef.current?.click()}
        >
          <div className="flex flex-col items-center gap-3">
            <UploadIcon />
            <div>
              <p className="text-gray-700 font-medium">Arrastra tus XML aquí</p>
              <p className="text-gray-400 text-sm mt-1">o haz clic para seleccionar archivos</p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.click();
              }}
              className="mt-2 px-4 py-2 rounded-lg bg-white border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Seleccionar archivos
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".xml"
              multiple
              className="hidden"
              onChange={handleInputChange}
            />
          </div>
        </div>

        {files.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-gray-700">
                Archivos seleccionados ({files.length})
              </h2>
              {files.length > 1 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-sm text-gray-400 hover:text-red-500 transition-colors"
                >
                  Limpiar todo
                </button>
              )}
            </div>
            <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 max-h-56 overflow-y-auto">
              {files.map((file, index) => (
                <li
                  key={`${file.name}-${index}`}
                  className="flex items-center justify-between px-3 py-2 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-gray-800">{file.name}</p>
                    <p className="text-gray-400 text-xs">{formatSize(file.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    className="ml-3 text-gray-400 hover:text-red-500 text-lg leading-none px-2"
                    aria-label={`Quitar ${file.name}`}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="button"
          disabled={files.length === 0 || converting}
          onClick={handleConvert}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 text-white font-medium py-3 transition-colors hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
        >
          {converting ? (
            <>
              <Spinner />
              Convirtiendo...
            </>
          ) : (
            'Convertir a TOML'
          )}
        </button>

        {successCount > 0 && (
          <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
            {successCount} archivo(s) convertidos correctamente. La descarga de{' '}
            <span className="font-medium">facturas.toml</span> debería haber comenzado.
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 whitespace-pre-line">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
