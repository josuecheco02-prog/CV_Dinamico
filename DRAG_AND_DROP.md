# Drag & Drop nativo en Angular — Guía de implementación

Implementación sin dependencias externas usando la HTML5 Drag and Drop API, señales de Angular y un patrón genérico que soporta múltiples colecciones reordenables en el mismo componente.

---

## 1. Concepto general

Cada tarjeta (`ep-card`) es un elemento arrastrable. Se rastrean tres señales:

| Señal | Tipo | Propósito |
|---|---|---|
| `itemDragFrom` | `number \| null` | Índice origen del arrastre |
| `itemDragOver` | `number \| null` | Índice sobre el que se pasa |
| `itemDragCollection` | `string \| null` | Colección activa (evita mezclar listas) |

Al soltar, se hace un `splice` inmutable sobre la copia de la señal del draft y se reasignan los `order` secuencialmente.

---

## 2. Tipo de colecciones

Define un union type con las claves de las colecciones reordenables del modelo:

```ts
type ItemCollectionKey = 'skills' | 'experience' | 'projects' | 'certifications' | 'achievements';
```

---

## 3. Señales de estado del drag

```ts
readonly itemDragFrom       = signal<number | null>(null);
readonly itemDragOver       = signal<number | null>(null);
readonly itemDragCollection = signal<ItemCollectionKey | null>(null);
```

---

## 4. Helpers privados

### 4.1 Leer la colección activa

```ts
private getCollectionItems(
  collection: ItemCollectionKey,
): Array<{ id: string; order: number; visible: boolean }> {
  const d = this.draft();
  if (!d) return [];
  switch (collection) {
    case 'skills':        return d.skills;
    case 'experience':    return d.experience;
    case 'projects':      return d.projects;
    case 'certifications':return d.certifications;
    case 'achievements':  return d.achievements;
  }
}
```

### 4.2 Escribir la colección activa (y reasignar `order`)

```ts
private setCollectionItems(collection: ItemCollectionKey, items: unknown[]): void {
  const d = this.draft();
  if (!d) return;

  const normalized = (items as Array<{ id: string; order?: number; visible?: boolean }>).map(
    (item, index) => ({
      ...item,
      order: index,                              // reindexación secuencial
      visible: typeof item.visible === 'boolean' ? item.visible : true,
    }),
  );

  switch (collection) {
    case 'skills':         this.draft.set({ ...d, skills:         normalized as Skill[] });        break;
    case 'experience':     this.draft.set({ ...d, experience:     normalized as Experience[] });   break;
    case 'projects':       this.draft.set({ ...d, projects:       normalized as Project[] });      break;
    case 'certifications': this.draft.set({ ...d, certifications: normalized as Certification[] });break;
    case 'achievements':   this.draft.set({ ...d, achievements:   normalized as Achievement[] });  break;
  }
}
```

---

## 5. Manejadores públicos del drag

```ts
onItemDragStart(collection: ItemCollectionKey, index: number): void {
  this.itemDragCollection.set(collection);
  this.itemDragFrom.set(index);
}

onItemDragOver(event: DragEvent, collection: ItemCollectionKey, index: number): void {
  event.preventDefault();                        // necesario para habilitar el drop
  this.itemDragCollection.set(collection);
  this.itemDragOver.set(index);
}

onItemDrop(event: DragEvent, collection: ItemCollectionKey, toIndex: number): void {
  event.preventDefault();
  const fromIndex = this.itemDragFrom();

  // Guarda: misma colección, índices distintos, origen conocido
  if (fromIndex === null || fromIndex === toIndex || this.itemDragCollection() !== collection) {
    this.onItemDragEnd();
    return;
  }

  const items = [...this.getCollectionItems(collection)];
  const [moved] = items.splice(fromIndex, 1);   // extrae el elemento origen
  items.splice(toIndex, 0, moved);              // lo inserta en el destino
  this.setCollectionItems(collection, items);
  this.onItemDragEnd();
}

onItemDragEnd(): void {
  this.itemDragFrom.set(null);
  this.itemDragOver.set(null);
  this.itemDragCollection.set(null);
}
```

---

## 6. Normalización al abrir el editor

Garantiza que todos los items tengan `order` y `visible` antes de operar sobre ellos:

```ts
private normalizeItems<T extends { id: string }>(
  items: T[],
): Array<T & { order: number; visible: boolean }> {
  return items.map((item, index) => {
    const entity = item as T & { order?: number; visible?: boolean };
    return {
      ...item,
      order:   typeof entity.order   === 'number'  ? entity.order   : index,
      visible: typeof entity.visible === 'boolean' ? entity.visible : true,
    };
  });
}
```

Y antes de guardar, ordenar y reindexar definitivamente:

```ts
private sortAndReindex<T extends { order: number }>(items: T[]): T[] {
  return [...items]
    .sort((a, b) => a.order - b.order)
    .map((item, index) => ({ ...item, order: index }));
}
```

---

## 7. Template HTML

Aplica los eventos nativos directamente al contenedor de la tarjeta:

```html
@for (skill of d.skills; track skill.id; let i = $index) {
  <div
    class="ep-card"
    draggable="true"
    (dragstart)="onItemDragStart('skills', i)"
    (dragover)="onItemDragOver($event, 'skills', i)"
    (drop)="onItemDrop($event, 'skills', i)"
    (dragend)="onItemDragEnd()"
  >
    <!-- Handle visual -->
    <span class="ep-section-row__handle" title="Arrastrar">⠿</span>

    <!-- Contenido de la tarjeta -->
  </div>
}
```

> Repite el mismo patrón para cada colección: `'experience'`, `'projects'`, etc.

---

## 8. Estilos SCSS

```scss
.ep-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;

  &__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.65rem;
  }
}

.ep-section-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  cursor: grab;
  user-select: none;                             // evita selección de texto al arrastrar
  transition: border-color 0.15s, background 0.15s, opacity 0.15s;

  &:active { cursor: grabbing; }

  // Estado: elemento siendo arrastrado
  &--dragging {
    opacity: 0.45;
    border-color: var(--color-accent);
  }

  // Estado: elemento sobre el que se pasa
  &--dragover {
    background: color-mix(in srgb, var(--color-accent) 8%, var(--color-surface));
    border-color: var(--color-accent);
  }

  &__handle {
    font-size: 1.1rem;
    color: var(--color-text-muted);
    flex-shrink: 0;
    line-height: 1;
  }
}
```

> **Nota**: Para activar las clases `--dragging` y `--dragover` hay que enlazarlas en el template usando las señales:
>
> ```html
> [class.ep-section-row--dragging]="itemDragFrom() === i && itemDragCollection() === 'skills'"
> [class.ep-section-row--dragover]="itemDragOver() === i && itemDragCollection() === 'skills'"
> ```

---

## 9. Resumen del flujo

```
dragstart → guarda colección + índice origen
    │
dragover  → previene default + actualiza índice hover
    │
drop      → splice + reindexación + limpieza de señales
    │
dragend   → limpieza de señales (por si drop no se disparó)
```

---

## 10. Requisitos del modelo

Cada ítem de las colecciones debe tener al menos:

```ts
interface ReorderableItem {
  id: string;       // para track en @for
  order: number;    // posición persistida
  visible: boolean; // visibilidad toggleable (opcional si no se usa)
}
```

El `order` se persiste en la base de datos y se usa como criterio de ordenación al cargar los datos.
