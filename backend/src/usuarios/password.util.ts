export type NivelPassword =
  'Débil' | 'Intermedia' | 'Fuerte';

export function evaluarPassword(
  password: string
): NivelPassword {

  const mayusculas = /[A-Z]/.test(password);
  const minusculas = /[a-z]/.test(password);
  const numeros = /[0-9]/.test(password);
  const simbolos = /[^A-Za-z0-9\s]/.test(password);

  const tipos = [
    mayusculas,
    minusculas,
    numeros,
    simbolos,
  ].filter(Boolean).length;

  if (password.length < 8 || tipos < 3) {
    return 'Débil';
  }

  if (password.length >= 12 && tipos === 4) {
    return 'Fuerte';
  }

  return 'Intermedia';
}