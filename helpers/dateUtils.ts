export function diasAte(dataISO?: string) {
  if (!dataISO) return null;

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const data = new Date(dataISO);
  data.setHours(0, 0, 0, 0);

  const diff = data.getTime() - hoje.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function diasAteProximoVencimento(dia: number) {
  if (!dia) return null;

  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = hoje.getMonth();

  // Próximo vencimento começa no mês atual
  let proximoVencimento = new Date(ano, mes, dia);

  // Se já passou esse dia no mês atual, vai para o próximo mês
  if (proximoVencimento < hoje) {
    proximoVencimento = new Date(ano, mes + 1, dia);
  }

  // Zera horas
  hoje.setHours(0, 0, 0, 0);
  proximoVencimento.setHours(0, 0, 0, 0);

  const diff = proximoVencimento.getTime() - hoje.getTime();

  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

// helpers/dateUtils.ts

//
// 🔹 Próxima ocorrência anual (aniversário, casamento, outro)
//
export function proximaOcorrencia(dataISO: string) {
  const hoje = new Date();
  const original = new Date(dataISO);

  const proxima = new Date(
    hoje.getFullYear(),
    original.getMonth(),
    original.getDate()
  );

  proxima.setHours(0, 0, 0, 0);
  hoje.setHours(0, 0, 0, 0);

  if (proxima < hoje) {
    proxima.setFullYear(proxima.getFullYear() + 1);
  }

  return proxima;
}

//
// 🔹 Dias até a próxima ocorrência (NUNCA negativo)
//
export function diasAteProximaData(dataISO: string) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const proxima = proximaOcorrencia(dataISO);
  const diff = proxima.getTime() - hoje.getTime();

  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

//
// 🔹 Tempo decorrido real (anos / meses / dias)
//
export function tempoDecorrido(dataISO: string) {
  const inicio = new Date(dataISO);
  const hoje = new Date();

  inicio.setHours(0, 0, 0, 0);
  hoje.setHours(0, 0, 0, 0);

  let anos = hoje.getFullYear() - inicio.getFullYear();
  let meses = hoje.getMonth() - inicio.getMonth();
  let dias = hoje.getDate() - inicio.getDate();

  if (dias < 0) {
    meses--;
    const ultimoDiaMesAnterior = new Date(
      hoje.getFullYear(),
      hoje.getMonth(),
      0
    ).getDate();
    dias += ultimoDiaMesAnterior;
  }

  if (meses < 0) {
    anos--;
    meses += 12;
  }

  return { anos, meses, dias };
}
