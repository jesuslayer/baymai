# Avisos y atribuciones

BayMai se distribuye bajo la licencia **PolyForm Noncommercial 1.0.0** (ver `LICENSE`): puedes usarla, probarla y modificarla con fines no comerciales; no puedes venderla, cobrar por ella ni usarla en un negocio. Las dependencias de terceros conservan sus propias licencias.

## Aviso de uso

BayMai es una herramienta **informativa** para organizar la información médica personal y mostrar advertencias documentadas. **No diagnostica, no receta, no cambia tratamientos y no sustituye a un médico ni a un farmacéutico.** Ante una emergencia, llama a los servicios de emergencia de tu país.

## Componentes de terceros

- [llama.cpp](https://github.com/ggml-org/llama.cpp) y [llama.rn](https://github.com/mybigday/llama.rn): licencia MIT.
- [Expo](https://expo.dev) y [React Native](https://reactnative.dev): licencia MIT.
- [SQLCipher](https://www.zetetic.net/sqlcipher/) a través de `expo-sqlite`: licencia BSD.
- Modelos **Gemma** (Google DeepMind): no se incluyen en la app. El usuario los descarga desde Hugging Face bajo los [Gemma Terms of Use](https://ai.google.dev/gemma/terms), que acepta al descargarlos.

## Fuentes de la base de advertencias

Las interacciones y precauciones de `src/domain/drugKnowledge.ts` se redactaron a partir de información pública de fichas técnicas (FDA, EMA, AEMPS) y del Formulario Modelo de la OMS. Es una lista limitada y puede contener errores; la ausencia de una advertencia no significa que una combinación sea segura.
