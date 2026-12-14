-- El tipo de cambio pasa del .env a la base: el agente lo carga desde el panel.
-- Cada cambio es una fila nueva (queda el historial) y vale el último
CREATE TABLE "tipo_cambio" (
    "id" SERIAL NOT NULL,
    "pesos_por_dolar" DECIMAL(12,2) NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tipo_cambio_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "tipo_cambio_positivo" CHECK ("pesos_por_dolar" > 0)
);
