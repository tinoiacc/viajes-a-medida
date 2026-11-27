-- Nombres únicos de proveedor y destino: si dos altas iguales llegan al mismo tiempo, la base rechaza la segunda.
-- Si la base ya tuviera nombres repetidos, esta migración falla: hay que unificarlos antes (o volver a correr el seed).
-- CreateIndex
CREATE UNIQUE INDEX "proveedor_nombre_key" ON "proveedor"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "destino_nombre_key" ON "destino"("nombre");
