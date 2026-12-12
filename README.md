# Terrazas de la Sierra · Prototipo Etapa 1

Prototipo local del sistema de gestión del condominio (demo para la Junta).

**Abrir:** doble clic en `ABRIR DEMO.bat` (o abrir `index.html` en Edge/Chrome). No requiere instalación ni internet.

## Qué incluye
- **Panel:** cobranza acumulada, unidades morosas, deuda por sector, gastos del mes y fondo de reserva.
- **Unidades:** 150 unidades (Edif. Uno, Edif. Dos, Casas) con estado de cuenta y saldo corrido.
- **Cobranza:** pagos en USD, Bs. (con tasa) o USDT; cuotas del mes; cuotas especiales; ingresos extraordinarios.
- **Gastos:** planilla mensual con 10% administración y 30% fondo de reserva.
- **Configuración:** porcentajes, tasas por mes, exportar a CSV/Excel, importar el listado maestro de unidades.
- **Ver como:** Administración, Junta (solo lectura) y Propietario (vista previa del portal de la Etapa 2).

## Datos
- Gastos ene–oct 2026: tomados del informe de gestión; las planillas cuadran al céntimo (total $50.405,32).
- Unidades, propietarios y pagos: **de ejemplo**. Se reemplazan con Configuración > Importar unidades.
- Plantilla de unidades: `Downloads\condominio\plantilla_unidades_terrazas.csv` (también en Configuración > Descargar plantilla). Solo `sector` y `codigo` son obligatorios; sin propietario la unidad queda "Por asignar".
- Todo se guarda en el navegador (localStorage). "Restablecer demo" vuelve a los datos iniciales.

## Caso de demostración (para la reunión con la Junta)
Menú **▶ Caso demo**: 9 pasos con el guion de lo que se dice en cada uno. Cada botón ejecuta la acción con datos preparados (gastos de noviembre, cuotas, pago en Bs., abono de un moroso, cuota especial de Casas) y abre la pantalla del resultado. La barra inferior permite avanzar con **Siguiente ▸** desde cualquier pantalla, incluso en las vistas de Junta y Propietario.

Antes de cada presentación: **Reiniciar caso** para empezar desde cero.
