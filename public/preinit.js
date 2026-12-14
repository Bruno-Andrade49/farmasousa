// Marca que o JS está ativo (os estados iniciais das animações dependem disso).
// Se o app não subir em 4 s, tira a marca para o conteúdo nunca ficar escondido.
document.documentElement.classList.add('js');
setTimeout(function () {
  if (!document.documentElement.classList.contains('is-ready')) document.documentElement.classList.remove('js');
}, 4000);

// A entrada com a cápsula toca uma vez por sessão (voltar à aba ou recarregar não repete).
try {
  if (sessionStorage.getItem('fs-intro')) document.documentElement.classList.add('no-intro');
  else sessionStorage.setItem('fs-intro', '1');
} catch (e) {
  /* sem sessionStorage: toca sempre */
}
