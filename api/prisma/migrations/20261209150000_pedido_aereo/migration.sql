-- Pedí tu aéreo: tipo de solicitud, detalle y tramos del pedido, y opciones de vuelo que carga el agente.
-- Las solicitudes que ya existen quedan como VIAJE_COMPLETO y no cambian.

-- AlterTable
ALTER TABLE "solicitud" ADD COLUMN     "tipo" VARCHAR(15) NOT NULL DEFAULT 'VIAJE_COMPLETO',
ALTER COLUMN "presupuesto_max" DROP NOT NULL;

-- CreateTable
CREATE TABLE "detalle_aereo" (
    "id_solicitud" INTEGER NOT NULL,
    "modalidad" VARCHAR(15) NOT NULL,
    "flexibilidad_fechas" VARCHAR(20),
    "clase" VARCHAR(15),
    "equipaje" VARCHAR(15),
    "escalas" VARCHAR(15),
    "horario" VARCHAR(15),
    "aerolinea_preferida" VARCHAR(100),
    "pasaporte_vigente" BOOLEAN,
    "visa_eeuu_vigente" BOOLEAN,
    "servicios_adicionales" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "moneda" VARCHAR(3) NOT NULL,

    CONSTRAINT "detalle_aereo_pkey" PRIMARY KEY ("id_solicitud")
);

-- CreateTable
CREATE TABLE "tramo_aereo" (
    "id" SERIAL NOT NULL,
    "id_solicitud" INTEGER NOT NULL,
    "orden" INTEGER NOT NULL,
    "codigo_origen" VARCHAR(3),
    "origen" VARCHAR(100) NOT NULL,
    "pais_origen" VARCHAR(60) NOT NULL,
    "codigo_destino" VARCHAR(3),
    "destino" VARCHAR(100) NOT NULL,
    "pais_destino" VARCHAR(60) NOT NULL,
    "fecha" DATE NOT NULL,

    CONSTRAINT "tramo_aereo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "opcion_aereo" (
    "id_opcion" INTEGER NOT NULL,
    "etiqueta" VARCHAR(40),
    "equipaje" VARCHAR(15) NOT NULL,
    "valida_hasta" TIMESTAMP(3) NOT NULL,
    "comentarios" VARCHAR(500),
    "nota_interna" VARCHAR(500),

    CONSTRAINT "opcion_aereo_pkey" PRIMARY KEY ("id_opcion")
);

-- CreateTable
CREATE TABLE "segmento_aereo" (
    "id" SERIAL NOT NULL,
    "id_opcion" INTEGER NOT NULL,
    "tramo" INTEGER NOT NULL,
    "orden" INTEGER NOT NULL,
    "aerolinea" VARCHAR(60) NOT NULL,
    "numero_vuelo" VARCHAR(10) NOT NULL,
    "origen" VARCHAR(100) NOT NULL,
    "destino" VARCHAR(100) NOT NULL,
    "salida" TIMESTAMP(0) NOT NULL,
    "llegada" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "segmento_aereo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tramo_aereo_id_solicitud_orden_key" ON "tramo_aereo"("id_solicitud", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "segmento_aereo_id_opcion_tramo_orden_key" ON "segmento_aereo"("id_opcion", "tramo", "orden");

-- AddForeignKey
ALTER TABLE "detalle_aereo" ADD CONSTRAINT "detalle_aereo_id_solicitud_fkey" FOREIGN KEY ("id_solicitud") REFERENCES "solicitud"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tramo_aereo" ADD CONSTRAINT "tramo_aereo_id_solicitud_fkey" FOREIGN KEY ("id_solicitud") REFERENCES "solicitud"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opcion_aereo" ADD CONSTRAINT "opcion_aereo_id_opcion_fkey" FOREIGN KEY ("id_opcion") REFERENCES "opcion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "segmento_aereo" ADD CONSTRAINT "segmento_aereo_id_opcion_fkey" FOREIGN KEY ("id_opcion") REFERENCES "opcion_aereo"("id_opcion") ON DELETE CASCADE ON UPDATE CASCADE;
