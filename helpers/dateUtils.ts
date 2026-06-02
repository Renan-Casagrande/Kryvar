function zerarHora(data: Date) {
  data.setHours(0, 0, 0, 0);
  return data;
}

function criarDataSegura(ano: number, mes: number, dia: number) {
  const ultimoDia = new Date(ano, mes + 1, 0).getDate();
  return new Date(ano, mes, Math.min(dia, ultimoDia));
}

function diasNoMes(ano: number, mes: number) {
  return new Date(ano, mes + 1, 0).getDate();
}

// Dias até data direta
export function diasAte(dataISO?: string) {
  if (!dataISO) return null;

  const hoje = zerarHora(new Date());
  const data = zerarHora(new Date(dataISO));

  if (isNaN(data.getTime())) return null;

  const diff = data.getTime() - hoje.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

// Dias até próximo vencimento
export function diasAteProximoVencimento(dia: number) {
  if (!dia) return null;

  const hoje = zerarHora(new Date());

  const ano = hoje.getFullYear();
  const mes = hoje.getMonth();

  let proximoVencimento = zerarHora(
    criarDataSegura(ano, mes, dia)
  );

  if (proximoVencimento < hoje) {
    proximoVencimento = zerarHora(
      criarDataSegura(ano, mes + 1, dia)
    );
  }

  const diff = proximoVencimento.getTime() - hoje.getTime();

  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function proximoVencimento(dia: number) {
  const hoje = new Date();
  hoje.setHours(0,0,0,0);

  let data = new Date(hoje.getFullYear(), hoje.getMonth(), dia);

  if (data < hoje) {
    data = new Date(hoje.getFullYear(), hoje.getMonth() + 1, dia);
  }

  return data;
}

// Próxima ocorrência anual
export function proximaOcorrencia(dataISO: string) {
  const hoje = zerarHora(new Date());
  const original = new Date(dataISO);

  if (isNaN(original.getTime())) return hoje;

  const proxima = zerarHora(
    new Date(
      hoje.getFullYear(),
      original.getMonth(),
      original.getDate()
    )
  );

  if (proxima < hoje) {
    proxima.setFullYear(proxima.getFullYear() + 1);
  }

  return proxima;
}

// Dias até próxima data (nunca negativo)
export function diasAteProximaData(dataISO: string) {
  const hoje = zerarHora(new Date());

  const proxima = proximaOcorrencia(dataISO);
  const diff = proxima.getTime() - hoje.getTime();

  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

// Tempo decorrido (anos / meses / dias)
export function tempoDecorrido(dataISO: string) {
  const inicio = zerarHora(new Date(dataISO));
  const hoje = zerarHora(new Date());

  if (isNaN(inicio.getTime())) {
    return { anos: 0, meses: 0, dias: 0 };
  }

  let anos = hoje.getFullYear() - inicio.getFullYear();
  let meses = hoje.getMonth() - inicio.getMonth();
  let dias = hoje.getDate() - inicio.getDate();

  if (dias < 0) {
    meses--;
    dias += diasNoMes(hoje.getFullYear(), hoje.getMonth() - 1);
  }

  if (meses < 0) {
    anos--;
    meses += 12;
  }

  return { anos, meses, dias };
}

// Gerar dias do ciclo
export function gerarDiasCiclo(
  dataInicioISO: string,
  duracaoCiclo: number,
  duracaoPeriodo: number,
  mes: number,
  ano: number
) {
  const diasMarcados: string[] = [];

  const inicio = new Date(dataInicioISO);
  if (isNaN(inicio.getTime())) return diasMarcados;

  let atual = new Date(inicio);

  const limite = new Date(ano + 1, 11, 31);

  while (atual <= limite) {
    for (let i = 0; i < duracaoPeriodo; i++) {
      const diaPeriodo = new Date(atual);
      diaPeriodo.setDate(diaPeriodo.getDate() + i);

      if (
        diaPeriodo.getMonth() === mes &&
        diaPeriodo.getFullYear() === ano
      ) {
        diasMarcados.push(diaPeriodo.toISOString().split("T")[0]);
      }
    }

    atual.setDate(atual.getDate() + duracaoCiclo);
  }

  return diasMarcados;
}