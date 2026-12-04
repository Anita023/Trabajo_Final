-- Ejecutar una vez sobre el esquema de gestión de una instalación de prueba.
BEGIN;

DO $$
DECLARE
    persona_contacto BIGINT;
    persona_inactiva BIGINT;
    red_comunidad BIGINT;
    red_profesional BIGINT;
BEGIN
    INSERT INTO personal_management.usuario (nombre, apellido, fecha_nacimiento, ciudad)
    VALUES ('Persona', 'Ejemplo Contacto', DATE '1994-03-12', 'Ciudad Ejemplo')
    RETURNING id INTO persona_contacto;

    INSERT INTO personal_management.usuario (nombre, apellido, fecha_nacimiento, ciudad)
    VALUES ('Persona', 'Ejemplo Sin Contacto', DATE '1998-07-21', 'Ciudad Ejemplo');

    INSERT INTO personal_management.usuario (nombre, apellido, fecha_nacimiento, ciudad, estado)
    VALUES ('Persona', 'Ejemplo Inactiva', DATE '1990-11-08', 'Ciudad Ejemplo', 0)
    RETURNING id INTO persona_inactiva;

    -- Números del rango ficticio 555-0100 a 555-0199.
    INSERT INTO personal_management.telefono (usuario_id, numero, tipo, activo)
    VALUES
        (persona_contacto, '+12025550101', 'Celular', TRUE),
        (persona_contacto, '+12025550102', 'Fijo', FALSE),
        (persona_contacto, '+12025550103', 'Trabajo', TRUE),
        (persona_inactiva, '+12025550104', 'Otro', FALSE);

    INSERT INTO personal_management.red_social (nombre)
    VALUES ('Comunidad Ejemplo')
    RETURNING id INTO red_comunidad;

    INSERT INTO personal_management.red_social (nombre)
    VALUES ('Red Profesional Ejemplo')
    RETURNING id INTO red_profesional;

    INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
    VALUES
        (red_comunidad, persona_contacto, 'https://example.com/comunidad/persona-contacto'),
        (red_profesional, persona_contacto, 'https://example.com/profesional/persona-contacto');
END;
$$;

COMMIT;
