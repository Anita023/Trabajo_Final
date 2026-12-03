// Importamos la librería para generar documentos PDF.
const PDFDocument = require('pdfkit');

// Clase encargada de construir el reporte de personas.
class GeneradorPDF {

    // Atributos privados para aplicar encapsulamiento.
    #personas;
    #correo;
    #fecha;

    constructor(personas, correo) {

        this.#personas = personas;
        this.#correo = correo;
        this.#fecha = new Date();
    }

    // Getter para obtener el total de personas.
    get totalPersonas() {
        return this.#personas.length;
    }

    // Método privado para construir el encabezado.
    #encabezado(doc) {

        doc.font('Helvetica-Bold')
            .fontSize(22)
            .fillColor('#17365D')
            .text('Reporte de personas', {
                align: 'center'
            });

        doc.moveDown(0.5);

        doc.font('Helvetica')
            .fontSize(12)
            .fillColor('#555555')
            .text('Sistema de gestión de personal', {
                align: 'center'
            });

        doc.moveDown(1.5);

        // Formateamos la fecha con la zona horaria de Colombia.
        const fechaFormateada = this.#fecha.toLocaleString(
            'es-CO',
            {
                timeZone: 'America/Bogota'
            }
        );

        doc.fontSize(10)
            .fillColor('#000000')
            .text(`Fecha de generación: ${fechaFormateada}`)
            .text(`Solicitado por: ${this.#correo}`)
            .text(`Total de personas activas: ${this.totalPersonas}`);

        doc.moveDown();

        // Dibujamos una línea divisoria.
        doc.moveTo(50, doc.y)
            .lineTo(doc.page.width - 50, doc.y)
            .strokeColor('#17365D')
            .stroke();

        doc.moveDown();
    }

    // Método privado para mostrar los datos de una persona.
    #mostrarPersona(doc, persona, indice) {

        // Agregamos una página si queda poco espacio.
        if (doc.y > doc.page.height - 220) {
            doc.addPage();
        }

        doc.font('Helvetica-Bold')
            .fontSize(14)
            .fillColor('#17365D')
            .text(
                `${indice + 1}. ${persona.nombre} ${persona.apellido}`
            );

        doc.moveDown(0.5);

        doc.font('Helvetica')
            .fontSize(11)
            .fillColor('#000000')
            .text(
                `Fecha de nacimiento: ${persona.fechaNacimiento ?? 'No registrada'}`
            )
            .text(
                `Edad: ${persona.edad ?? 'No registrada'} años`
            )
            .text(
                `Ciudad: ${persona.ciudad ?? 'No registrada'}`
            );

        doc.moveDown(0.5);

        // Mostramos los teléfonos activos.
        this.#mostrarTelefonos(doc, persona.telefonos);

        doc.moveDown(0.5);

        // Mostramos los perfiles sociales.
        this.#mostrarPerfiles(doc, persona.perfiles);

        doc.moveDown();

        // Línea para separar las personas.
        doc.moveTo(50, doc.y)
            .lineTo(doc.page.width - 50, doc.y)
            .strokeColor('#CCCCCC')
            .stroke();

        doc.moveDown();
    }

    // Método privado para mostrar los teléfonos.
    #mostrarTelefonos(doc, telefonos = []) {

        doc.font('Helvetica-Bold')
            .fontSize(11)
            .fillColor('#17365D')
            .text('Teléfonos activos:');

        doc.font('Helvetica')
            .fillColor('#000000');

        // Filtramos únicamente los teléfonos activos.
        const activos = telefonos.filter(
            telefono =>
                telefono.activo === true ||
                telefono.activo === 1
        );

        if (activos.length === 0) {

            doc.text('No tiene teléfonos activos registrados.');

            return;
        }

        for (const telefono of activos) {

            doc.text(
                `- ${telefono.numero} (${telefono.tipo})`,
                {
                    indent: 10
                }
            );
        }
    }

    // Método privado para mostrar las redes sociales.
    #mostrarPerfiles(doc, perfiles = []) {

        doc.font('Helvetica-Bold')
            .fontSize(11)
            .fillColor('#17365D')
            .text('Redes sociales:');

        doc.font('Helvetica')
            .fillColor('#000000');

        if (perfiles.length === 0) {

            doc.text('No tiene perfiles sociales registrados.');

            return;
        }

        for (const perfil of perfiles) {

            doc.text(
                `- ${perfil.red}: ${perfil.urlPerfil}`,
                {
                    indent: 10
                }
            );
        }
    }

    // Método privado para numerar todas las páginas.
    #numerarPaginas(doc) {

        const rango = doc.bufferedPageRange();

        for (
            let i = rango.start;
            i < rango.start + rango.count;
            i++
        ) {

            // Seleccionamos la página correspondiente.
            doc.switchToPage(i);

            // Conservamos el margen inferior original.
            const margenOriginal = doc.page.margins.bottom;

            // Ajustamos temporalmente el margen para el pie de página.
            doc.page.margins.bottom = 0;

            doc.font('Helvetica')
                .fontSize(9)
                .fillColor('#777777')
                .text(
                    `Página ${i - rango.start + 1} de ${rango.count}`,
                    50,
                    doc.page.height - 35,
                    {
                        align: 'center',
                        width: doc.page.width - 100,
                        lineBreak: false
                    }
                );

            // Restauramos el margen original.
            doc.page.margins.bottom = margenOriginal;
        }
    }

    // Método público para generar el documento.
    generar() {

        return new Promise((resolve, reject) => {

            // Creamos el documento PDF.
            const doc = new PDFDocument({
                size: 'A4',
                margins: {
                    top: 50,
                    bottom: 60,
                    left: 50,
                    right: 50
                },
                bufferPages: true,
                info: {
                    Title: 'Reporte de personas',
                    Author: 'Sistema de gestión de personal',
                    Subject: 'Reporte de personas activas'
                }
            });

            // Arreglo para almacenar los fragmentos del PDF.
            const fragmentos = [];

            doc.on('data', fragmento => {
                fragmentos.push(fragmento);
            });

            // Retornamos el documento completo como Buffer.
            doc.on('end', () => {
                resolve(Buffer.concat(fragmentos));
            });

            // Controlamos los errores de generación.
            doc.on('error', reject);

            try {

                // Construimos el encabezado.
                this.#encabezado(doc);

                // Verificamos si existen personas.
                if (this.totalPersonas === 0) {

                    doc.font('Helvetica')
                        .fontSize(12)
                        .fillColor('#000000')
                        .text(
                            'No existen personas activas registradas.',
                            {
                                align: 'center'
                            }
                        );

                } else {

                    // Recorremos las personas registradas.
                    this.#personas.forEach((persona, indice) => {

                        this.#mostrarPersona(
                            doc,
                            persona,
                            indice
                        );
                    });
                }

                // Numeramos todas las páginas.
                this.#numerarPaginas(doc);

                // Finalizamos el documento.
                doc.end();

            } catch (error) {

                doc.destroy();
                reject(error);
            }
        });
    }
}

// Exportamos la clase.
module.exports = GeneradorPDF;