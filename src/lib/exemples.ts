// Exercices d'exemple pour tester l'affichage (seront remplacés par ceux de la base, étape 6)

export const exempleArabe = String.raw`**التمرين الأول**

لتكن $f$ الدالة المعرفة على $\mathbb{R}$ بـ: $f(x) = x^2 - 4x + 3$، و $(C_f)$ تمثيلها البياني في معلم متعامد ومتجانس.

1. احسب $f(0)$ و $f(1)$ و $f(3)$.
2. بيّن أنه من أجل كل عدد حقيقي $x$: $f(x) = (x-2)^2 - 1$.
3. ادرس اتجاه تغير الدالة $f$ على كل من المجالين $]-\infty ; 2]$ و $[2 ; +\infty[$.
4. حل في $\mathbb{R}$ المعادلة $f(x) = 0$، ثم فسّر النتيجة بيانيًا.

$$\lim_{x \to +\infty} \frac{f(x)}{x} = +\infty$$
`;

export const exempleFrancais = String.raw`**Exercice 2**

On considère la suite $(u_n)$ définie par $u_0 = 2$ et, pour tout entier naturel $n$, $u_{n+1} = \frac{1}{2}u_n + 3$.

1. Calculer $u_1$ et $u_2$.
2. On pose $v_n = u_n - 6$. Montrer que $(v_n)$ est une suite géométrique dont on précisera la raison.
3. Exprimer $v_n$, puis $u_n$, en fonction de $n$.

$$S_n = \sum_{k=0}^{n} v_k = -4 \times \frac{1 - \left(\frac{1}{2}\right)^{n+1}}{1 - \frac{1}{2}}$$
`;
