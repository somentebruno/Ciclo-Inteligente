# Design System - Ciclo Inteligente

## Ícones

### Biblioteca Padrão
O projeto usa **@heroicons/react** (`^2.2.0`) para todos os ícones da interface. Esta é a versão oficial do Heroicons para React, mantida pela Tailwind Labs.

### Como Usar
Importar os ícones do pacote `@heroicons/react/24/outline` ou `@heroicons/react/24/solid`:

```jsx
import { 
  QuestionMarkCircleIcon, 
  BellIcon, 
  MoonIcon, 
  SunIcon 
} from '@heroicons/react/24/outline';

// Usar em um componente
<button>
  <QuestionMarkCircleIcon className="w-5 h-5" />
</button>
```

### Variantes Disponíveis
- **Outline** (`@heroicons/react/24/outline`) — versão vazada, ideal para interfaces
- **Solid** (`@heroicons/react/24/solid`) — versão preenchida, para destaque

### Tamanhos Recomendados
- Navbar/toolbar: `w-5 h-5`
- Sidebar: `w-6 w-6`
- Destaques/botões grandes: `w-8 h-8`

### Por Que Heroicons?
- Ícones profissionais e consistentes
- Integração nativa com Tailwind CSS
- Mantida pela Tailwind Labs (confiável)
- Evita reinventar a roda com SVGs customizados

---

## Tipografia

### Fonte Padrão
O projeto usa a fonte **Inter** em toda a interface.

### Configuração
Inter é carregada via Google Fonts ou pode ser instalada localmente. A configuração padrão é aplicada via Tailwind CSS no `tailwind.config.js`.

### Uso
```jsx
// Padrão do projeto — Inter é aplicada automaticamente
<h1 className="font-semibold">Título</h1>
<p className="text-sm">Parágrafo</p>
```

---

## Cores Principais
- **Brand**: `brand-600` (azul principal)
- **Texto**: `slate-900` (escuro), `slate-600` (médio), `slate-500` (claro)
- **Fundo**: `slate-50` (claro), `slate-900` (sidebar escura)

---

## Referências
- [Heroicons Docs](https://heroicons.com)
- [Tailwind CSS](https://tailwindcss.com)
