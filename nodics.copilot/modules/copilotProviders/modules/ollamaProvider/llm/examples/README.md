# ollamaProvider examples

Use `conversation` for normal answers and `structuredTool` for JSON planning.
This example chooses a profile and two generation settings.

```js
module.exports = {
    copilot: { providers: {
        default: { profile: 'structuredTool' },
        adapters: { ollama: {
            generation: { temperature: 0, seed: 42 }
        } }
    } }
};
```
