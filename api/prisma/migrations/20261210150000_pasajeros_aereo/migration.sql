-- Pedí tu aéreo: los pasajeros pasan a cargarse por categoría de tarifa, sin edades.
-- Adultos (12 años o más), niños (de 2 a 11) y bebés (menores de 2, viajan en brazos).
-- Los menores de la solicitud son los niños más los bebés; los bebés se guardan aparte en el detalle.

-- AlterTable
ALTER TABLE "detalle_aereo" ADD COLUMN     "cantidad_bebes" INTEGER NOT NULL DEFAULT 0;

-- Los pedidos que ya estaban cargados con edades pasan a las categorías: los bebés se cuentan aparte
-- y los de 12 años o más se suman a los adultos. Las solicitudes de viaje completo no cambian.
UPDATE "detalle_aereo" AS d
SET "cantidad_bebes" = (SELECT count(*) FROM unnest(s."edades_menores") AS e(edad) WHERE e.edad < 2)
FROM "solicitud" AS s
WHERE s."id" = d."id_solicitud";

UPDATE "solicitud" AS s
SET "cantidad_adultos" = s."cantidad_adultos" + m.mayores,
    "cantidad_menores" = s."cantidad_menores" - m.mayores,
    "edades_menores" = ARRAY[]::INTEGER[]
FROM (
    SELECT "id", (SELECT count(*) FROM unnest("edades_menores") AS e(edad) WHERE e.edad >= 12)::INTEGER AS mayores
    FROM "solicitud"
    WHERE "tipo" = 'SOLO_AEREO'
) AS m
WHERE s."id" = m."id";
