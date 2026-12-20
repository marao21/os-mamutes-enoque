# Livro de Enoque (1 Enoque)

O arquivo `enoque.json` tem o texto do livro em português: 108 capítulos e 1.079
versículos, na divisão de R. H. Charles.

- **Tradução:** Une Sacra — unesacra.com
- **Feita a partir de:** a versão inglesa de Robert Henry Charles (1917), que está
  em domínio público (fonte: https://en.wikisource.org/wiki/The_Book_of_Enoch_(Charles))
- **Licença:** CC BY-NC-SA 4.0 — https://creativecommons.org/licenses/by-nc-sa/4.0/
- **Edição:** 3.3

A licença obriga a três coisas, e elas valem para qualquer lugar onde este texto
aparecer, inclusive dentro do aplicativo:

1. **Dar o crédito** à Une Sacra, com o endereço do site e o nome da licença.
2. **Não vender** o texto nem cobrar por ele.
3. **Manter aberto:** quem receber este texto pode repassá-lo, sob esta mesma licença.

## Formato do arquivo

Uma lista de 108 capítulos. Cada capítulo é uma lista de versículos, e cada
versículo é o texto puro, sem o número:

```
[
  ["Palavras da bênção de Enoque, com que ele abençoou...", "E ele tomou a sua parábola..."],
  ...
]
```

O versículo 1 do capítulo 1 é `enoque[0][0]`. É o mesmo formato dos arquivos de
`public/bible`, só que de um livro só.
