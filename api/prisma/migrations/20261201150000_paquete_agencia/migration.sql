-- CreateTable
CREATE TABLE "paquete_agencia" (
    "id" SERIAL NOT NULL,
    "titulo" VARCHAR(120) NOT NULL,
    "precio" DECIMAL(12,2) NOT NULL,
    "moneda" VARCHAR(3) NOT NULL,
    "aclaracion_precio" VARCHAR(20),
    "informacion" VARCHAR(3000) NOT NULL,
    "viaje_desde" DATE,
    "viaje_hasta" DATE,
    "imagen" BYTEA NOT NULL,
    "imagen_tipo" VARCHAR(20) NOT NULL,
    "publicado" BOOLEAN NOT NULL DEFAULT true,
    "fecha_alta" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_modificacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "paquete_agencia_pkey" PRIMARY KEY ("id")
);
