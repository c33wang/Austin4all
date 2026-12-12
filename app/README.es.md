# Austin4all: guía en español

> Traducción automática: necesita revisión de un hablante nativo.

Austin4all ayuda a residentes del **centro de Texas** a encontrar ayuda gratis en su idioma. Funciona con **Claude** (inteligencia artificial) y **Tavily** (búsqueda en sitios oficiales).

Usted describe su problema con sus propias palabras. La app le dice:

- qué tan urgente es
- qué hacer primero
- a qué oficina llamar y por qué
- cómo dar seguimiento, con un mensaje que usted revisa y envía

Guía para residentes, con ejemplos: [public/guide.html](public/guide.html) (en la app: /guide.html) · Guion de demostración: [DEMO.md](DEMO.md)

## Dónde funciona

Solo en los condados de **Travis, Williamson, Hays, Bastrop y Caldwell**. Ciudades: Austin, Round Rock, Georgetown, Cedar Park, Leander, Pflugerville, Hutto, Taylor, Manor, Kyle, Buda, San Marcos, Bastrop y Lockhart.

Si vive en otro lugar, la app le muestra un mensaje corto y no guarda nada. **Si es una emergencia, llame al 911.** Para ayuda en cualquier parte de Texas, llame al **2-1-1**.

## Cómo usarla

1. Escriba su código postal (ZIP). Si su código postal está en dos condados, la app le pregunta en cuál vive. **Nunca pedimos su dirección.**
2. En **Pedir ayuda**, escriba qué pasa. Por ejemplo: "Recibí un aviso de que me van a cortar la luz el viernes".
3. Vea el color de urgencia:
   - **Rojo:** peligro, llame al 911 ahora
   - **Naranja:** actúe hoy
   - **Amarillo:** actúe esta semana
   - **Verde:** información
4. Siga los pasos de **Qué hacer primero**. Si hay peligro, estos pasos aparecen de inmediato, aun antes de dar su código postal.
5. Si la IA está activa, también verá un plan corto de 5 a 7 pasos (máximo 200 palabras), en inglés o español, buscado en sitios oficiales del momento, con sus fuentes al final.
6. En **A quién contactar**, cada tarjeta dice por qué esa oficina, a quién cubre, quién califica, qué tener listo, el enlace oficial y la fecha en que lo revisamos.
7. Toque **Redactar un mensaje** para recibir un borrador. Cambie los espacios como `[su nombre]`, cópielo y envíelo usted. La app nunca envía nada por usted.
8. Al llamar, diga **"Spanish, interpreter please"** si necesita un intérprete gratis.

## Otras secciones

- **¿Qué puedo recibir?:** 4 preguntas para ver qué programas podrían ayudarle. Es un cálculo, no una aprobación.
- **Directorio:** todos los contactos verificados para su zona, y una lista de lo que aún no está verificado.
- **Novedades:** cambios recientes en los programas. Tavily vuelve a leer las páginas oficiales para detectar cambios.

## Privacidad y seguridad

- Antes de enviar su texto a la inteligencia artificial, la app borra teléfonos, correos y direcciones.
- La IA busca en internet usando solo el tipo de ayuda y su zona, nunca lo que usted escribió.
- Cada teléfono que muestra la IA debe estar en nuestro directorio verificado o en una página oficial o de la organización encontrada en esa búsqueda. Si no, su respuesta se descarta y se muestra el directorio.
- La app no da diagnósticos médicos ni consejos legales. Le indica la oficina o el profesional correcto.
- Los números de emergencia (911, 988, 2-1-1) siempre se muestran, aunque la IA no esté disponible.

## Para desarrolladores

Vea el [README en inglés](README.md) para instalar, configurar y correr las pruebas.
