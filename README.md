# Passada

PWA (web app instalável) de treinos de esteira para iPhone. Funciona offline, sem conta, sem servidor e sem loja.

## Instalar no iPhone

1. Abra o endereço publicado no Safari.
2. Toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.
3. Abra pelo ícone e só então monte seus treinos: o app instalado guarda dados separados do Safari.

Os dados ficam apenas no aparelho. Use **Ajustes > Backup** para guardar uma cópia.

## Controle automático da esteira

Requer uma esteira com Bluetooth **FTMS** (Fitness Machine Service) e o navegador gratuito
[Bluefy](https://apps.apple.com/app/id1492822055), porque o iOS não oferece Bluetooth a páginas web no Safari.

- Os dados do Bluefy também são separados: leve os treinos com copiar/colar backup.
- Se a esteira for parada pelo painel ou pela chave de segurança, o app pausa e nunca religa sozinho.
- Teste primeiro andando devagar e sempre com a chave de segurança presa à roupa.

## Desenvolvimento

```
npm install
npm run dev      # servidor local
npm test         # testes
npm run build    # gera dist/
```

| Pasta | Conteúdo |
| --- | --- |
| `src/domain` | Regras puras: treino, linha do tempo, sessão, agenda, esteira |
| `src/application` | Casos de uso, estado e interfaces (portas) |
| `src/infrastructure` | Armazenamento, áudio, tela acesa, Bluetooth, catálogo de esteiras |
| `src/presentation` | Telas, componentes, textos e estilos |

O catálogo (`src/infrastructure/treadmillCatalog.ts`) guarda a fonte de cada modelo. Para incluir outro, adicione uma linha.

## Publicação

`.github/workflows/deploy.yml` testa e publica no GitHub Pages a cada push na `main`.
