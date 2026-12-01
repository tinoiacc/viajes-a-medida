-- AlterTable
ALTER TABLE "solicitud" ADD COLUMN     "ciudad_salida" VARCHAR(100),
ADD COLUMN     "dieta_especial" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "edades_menores" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "flexibilidad_fechas" VARCHAR(20),
ADD COLUMN     "motivo_viaje" VARCHAR(20),
ADD COLUMN     "movilidad_reducida" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "necesita_aereo" VARCHAR(20),
ADD COLUMN     "regimen_comidas" VARCHAR(20),
ADD COLUMN     "tipos_alojamiento" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "viaja_con_mascota" BOOLEAN NOT NULL DEFAULT false;
