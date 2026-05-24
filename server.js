const express = require('express');
const { Pool } = require('pg');
const app = express();
const PORT = process.env.PORT || 3000;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Crear la tabla si no existe
async function initDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS medios (
        id SERIAL PRIMARY KEY,
        titulo VARCHAR(100) NOT NULL,
        tipo VARCHAR(20) NOT NULL,
        url_medio TEXT NOT NULL
      );
    `);
    console.log("Tabla 'medios' verificada/creada con éxito.");
  } catch (err) {
    console.error("Error al inicializar la base de datos:", err);
  }
}
initDB();
app.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM medios ORDER BY id DESC');
    const items = result.rows;

    let cardHtml = '';
    items.forEach(item => {
      const botonEliminar = `
        <form action="/delete/${item.id}" method="POST" onsubmit="return confirm('¿Seguro que quieres borrar este recurso?');" class="inline">
          <button type="submit" class="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50 transition duration-150" title="Eliminar recurso">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </form>
      `;

      if (item.tipo === 'video') {
        let embedUrl = item.url_medio;
        if(embedUrl.includes('watch?v=')) {
          embedUrl = embedUrl.replace('watch?v=', 'embed/');
        } else if(embedUrl.includes('youtu.be/')) {
          embedUrl = embedUrl.replace('youtu.be/', 'youtube.com/embed/');
        }
        cardHtml += `
          <div class="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200 flex flex-col justify-between">
            <div>
              <div class="aspect-w-16 aspect-h-9 bg-black">
                <iframe class="w-full h-48" src="${embedUrl}" frameborder="0" allowfullscreen></iframe>
              </div>
              <div class="p-4">
                <span class="px-2 py-1 text-xs font-semibold text-red-600 bg-red-100 rounded-full">YouTube Video</span>
                <h3 class="mt-2 text-lg font-bold text-gray-900">${item.titulo}</h3>
              </div>
            </div>
            <div class="p-4 pt-0 border-t border-gray-50 flex justify-end">
              ${botonEliminar}
            </div>
          </div>
        `;
      } else {
        cardHtml += `
          <div class="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200 flex flex-col justify-between">
            <div>
              <img class="w-full h-48 object-cover" src="${item.url_medio}" alt="${item.titulo}" onerror="this.src='https://images.unsplash.com/photo-1594322436404-5a0526db4d13?w=500'"/>
              <div class="p-4">
                <span class="px-2 py-1 text-xs font-semibold text-blue-600 bg-blue-100 rounded-full">Imagen Externa</span>
                <h3 class="mt-2 text-lg font-bold text-gray-900">${item.titulo}</h3>
              </div>
            </div>
            <div class="p-4 pt-0 border-t border-gray-50 flex justify-end">
              ${botonEliminar}
            </div>
          </div>
        `;
      }
    });

    const html = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Catálogo de Medios Digitales</title>
      <script src="https://cdn.tailwindcss.com"></script>
    </head>
    <body class="bg-gray-50 font-sans min-h-screen">
      <nav class="bg-indigo-600 p-4 text-white shadow-md">
        <div class="max-w-6xl mx-auto flex justify-between items-center">
          <h1 class="text-xl font-bold tracking-wide">MediaHub Dinámico</h1>
          <span class="text-xs bg-indigo-500 px-3 py-1 rounded-full border border-indigo-400">Render + Postgres</span>
        </div>
      </nav>

      <main class="max-w-6xl mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-fit sticky top-6">
          <h2 class="text-lg font-bold text-gray-800 mb-4">Añadir Nuevo Medio</h2>
          <form action="/add" method="POST" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">Título del recurso</label>
              <input type="text" name="titulo" required class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border bg-gray-50 text-sm">
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Tipo de Medio</label>
              <select name="tipo" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border bg-gray-50 text-sm">
                <option value="imagen">Imagen (URL de Unsplash, Imgur, etc.)</option>
                <option value="video">Video (URL de YouTube)</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Enlace del medio (Nube)</label>
              <input type="text" name="url_medio" required placeholder="https://..." class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border bg-gray-50 text-sm">
            </div>
            <button type="submit" class="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md transition duration-150 ease-in-out text-sm shadow-sm">
              Guardar en Base de Datos
            </button>
          </form>
        </div>

        <div class="lg:col-span-2">
          <h2 class="text-xl font-bold text-gray-800 mb-4">Recursos Guardados</h2>
          ${cardHtml.length === 0 ? `
            <div class="text-center p-12 bg-white rounded-xl border-2 border-dashed border-gray-300 text-gray-500">
              Aún no hay medios registrados. ¡Prueba agregando el primero desde el formulario!
            </div>
          ` : `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
              ${cardHtml}
            </div>
          `}
        </div>
      </main>
    </body>
    </html>
    `;
    res.send(html);
  } catch (err) {
    console.error(err);
    res.status(500).send("Error interno al cargar los datos.");
  }
});

app.post('/add', async (req, res) => {
  const { titulo, tipo, url_medio } = req.body;
  try {
    await pool.query('INSERT INTO medios (titulo, tipo, url_medio) VALUES ($1, $2, $3)', [titulo, tipo, url_medio]);
    res.redirect('/');
  } catch (err) {
    console.error(err);
    res.status(500).send("Error al guardar el medio.");
  }
});

app.post('/delete/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM medios WHERE id = $1', [id]);
    res.redirect('/');
  } catch (err) {
    console.error(err);
    res.status(500).send("Error al intentar eliminar el recurso.");
  }
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo perfectamente en el puerto ${PORT}`);
});