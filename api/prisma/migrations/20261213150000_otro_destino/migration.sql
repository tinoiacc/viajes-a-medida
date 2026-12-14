-- "Otro destino": el cliente puede pedir un destino que no está en la lista. Se guarda lo que escribió
-- (la ciudad y el país) y queda sin destino del catálogo hasta que el agente se lo asigna.
-- Los destinos pedidos que ya existen no cambian.

-- AlterTable
ALTER TABLE "destino_solicitado" ALTER COLUMN "id_destino" DROP NOT NULL,
ADD COLUMN     "pais" VARCHAR(100),
ADD COLUMN     "ciudad" VARCHAR(100);

-- Cada destino pedido tiene su destino del catálogo, o la ciudad y el país que escribió el cliente
ALTER TABLE "destino_solicitado" ADD CONSTRAINT "destino_solicitado_destino_o_ciudad_check"
CHECK ("id_destino" IS NOT NULL OR ("ciudad" IS NOT NULL AND "pais" IS NOT NULL));
