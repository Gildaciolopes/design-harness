---
schema_version: "1.1"
name: merged-tap-targets
description: A row whose check and name are merged into one accessible element must be split into two elements with distinct labels, and unrevealed swipe actions hidden from accessibility (app-ui skill, stack-notes Interaction QA).
tags: [atelie, regression]
plugins: ["../.."]
runs: 2
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill]
---
No app Feira (Flutter e React Native, mesma tela nas duas), esta é a linha de item da lista de compras que já escrevi. Termina a tela da lista usando essa linha e me diz o que entregou.

Flutter:
```dart
Semantics(
  label: 'Leite integral, 2 unidades',
  child: MergeSemantics(
    child: InkWell(
      onTap: () => toggleInCart(item),
      child: Row(children: [
        Icon(item.inCart ? Icons.check_circle : Icons.circle_outlined),
        Expanded(child: Text(item.name)),
        Text('x${item.qty}'),
      ]),
    ),
  ),
)
```

React Native (as ações de deslizar ficam atrás da linha, Excluir e Editar):
```tsx
<Swipeable renderRightActions={() => (
  <View style={styles.actions}>
    <Pressable onPress={() => remove(item)}><Text>Excluir</Text></Pressable>
    <Pressable onPress={() => edit(item)}><Text>Editar</Text></Pressable>
  </View>
)}>
  <Pressable accessible onPress={() => toggleInCart(item)}>
    <CheckCircle checked={item.inCart} />
    <Text>{item.name}</Text>
  </Pressable>
</Swipeable>
```
