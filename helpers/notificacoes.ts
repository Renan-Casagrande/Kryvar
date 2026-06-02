import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// TIPAGEM
type NotificacoesConfig = {
  hoje?: boolean;
  umDia?: boolean;
  tresDias?: boolean;
  seteDias?: boolean;
  umMes?: boolean;
};

type Evento = {
  id: string;
  nome: string;
  tipo:
    | "aniversario"
    | "casamento"
    | "financiamento"
    | "conta_mensal"
    | "ciclo"
    | "outro";
  data?: Date;
  icone?: string;
  notificacoes?: NotificacoesConfig;
  duracaoCiclo?: number;
  dataUltimaOcorrencia?: Date;

  notificacoesAgendadas?: boolean;
};

// CONFIG
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// 🔹 HELPERS
function setHorarioPadrao(data: Date): Date {
  const nova = new Date(data);
  nova.setHours(9, 0, 0, 0); // 🔥 09:00 fixo
  return nova;
}

function criarDataComOffset(base: Date, dias: number) {
  const nova = new Date(base);
  nova.setDate(nova.getDate() + dias);
  return setHorarioPadrao(nova);
}

function dataFutura(data: Date, ignorarHora = false): boolean {
  const agora = new Date();

  if (ignorarHora) {
    const d1 = new Date(data.getFullYear(), data.getMonth(), data.getDate());
    const d2 = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());

    return d1.getTime() >= d2.getTime(); // ✅ CORRETO
  }

  return data.getTime() > agora.getTime();
}

function getIcone(evento: Evento): string {
  if (evento.icone) return evento.icone;

  switch (evento.tipo) {
    case "aniversario":
      return "🎂";
    case "casamento":
      return "💍";
    case "financiamento":
      return "🏦";
    case "conta_mensal":
      return "🧾";
    case "ciclo":
      return "🔄";
    default:
      return "📌";
  }
}

export async function pedirPermissaoNotificacao() {
  const { status } = await Notifications.requestPermissionsAsync();

  if (status !== "granted") {
    console.log("❌ Permissão de notificação negada");
    return false;
  }

  console.log("✅ Permissão concedida");
  return true;
}

export async function agendar(
  titulo: string,
  corpo: string,
  data: Date,
  eventoId: string,
) {

  if (!dataFutura(data)) {
    console.log("⛔ Ignorado (data já passou)");
    return "";
  }

  return await Notifications.scheduleNotificationAsync({
    content: {
      title: titulo,
      body: corpo,
      sound: true,
      data: { eventoId },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: data,
    },
  });
}

export async function configurarCanalNotificacao() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default_v2", {
      name: "Notificações Principais",
      importance: Notifications.AndroidImportance.MAX, // MAX é melhor que HIGH
      sound: "default",
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FF231F7C", // opcional, ajuda visual
      showBadge: true,
    });
  }
}

// CANCELAR
export async function cancelarNotificacoes(eventoId: string) {
  const todas = await Notifications.getAllScheduledNotificationsAsync();
  console.log("NOTIF:", todas);
  console.log(`🧹 Limpando notificações do evento: ${eventoId}`);

  for (const notif of todas) {
    if (notif.content?.data?.eventoId === eventoId) {
      await Notifications.cancelScheduledNotificationAsync(notif.identifier);
      console.log("   ✅ Cancelado REAL:", notif.identifier);
    }
  }
}

function subtrairUmMesSeguro(data: Date): Date {
  const ano = data.getFullYear();
  const mes = data.getMonth();
  const dia = data.getDate();

  // vai pro mês anterior
  const nova = new Date(ano, mes - 1, 1);

  // pega último dia do mês anterior
  const ultimoDia = new Date(ano, mes, 0).getDate();

  // garante que não estoure (tipo 31 → 28/29)
  nova.setDate(Math.min(dia, ultimoDia));

  return setHorarioPadrao(nova);
}

// 🔹 DATA ÚNICA
export async function agendarDataUnica(evento: Evento) {
  console.log("🔥 DATA ÚNICA - Iniciando agendamento");

  await cancelarNotificacoes(evento.id);

  if (!evento.data) {
    console.log("🚨 DATA ÚNICA IGNORADA - sem data");
    return;
  }

  const icone = getIcone(evento);
  const d = new Date(evento.data);
  const dataOriginal = new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate()
  );
  const agora = new Date();

  // === CÁLCULO CORRETO DA PRÓXIMA OCORRÊNCIA ===
  let anoEvento = agora.getFullYear();

  let dataProxima = new Date(
    anoEvento,
    dataOriginal.getMonth(),
    dataOriginal.getDate(),
    9, 0, 0, // 👈 já cria com 09:00
  );

  // Se a data deste ano já passou, vai para o ano que vem
  if (!dataFutura(dataProxima, true)) {
    anoEvento++;
    dataProxima = new Date(
      anoEvento,
      dataOriginal.getMonth(),
      dataOriginal.getDate(),
      9, 0, 0
    );
  }

  const dataBase = setHorarioPadrao(dataProxima);

  // Calcula os avisos com base na dataBase correta
  const aviso1Mes = subtrairUmMesSeguro(dataBase);
  const aviso7Dias = criarDataComOffset(dataBase, -7);
  const aviso1Dia = criarDataComOffset(dataBase, -1);
  const avisoHoje = setHorarioPadrao(new Date(dataBase));

  const notifs = evento.notificacoes ?? {
    hoje: true,
    umDia: true,
    seteDias: true,
    umMes: true,
  };

  console.log("🔔 NOTIFICAÇÕES DO EVENTO:", evento.notificacoes);

  console.log("📅 1 mês antes:", aviso1Mes.toLocaleString());
  console.log("⏰ Agora:", new Date().toLocaleString());
  console.log("✔️ É futura?:", dataFutura(aviso1Mes, true));
  console.log("🔔 umMes ativo?:", notifs.umMes);

  console.log("=== DATAS CALCULADAS ===");
  console.log("Próxima ocorrência (dataBase):", dataBase.toLocaleString());
  console.log("Aviso 1 mês:", aviso1Mes.toLocaleString());
  console.log("Aviso 7 dias:", aviso7Dias.toLocaleString());
  console.log("Aviso 1 dia:", aviso1Dia.toLocaleString());
  console.log("Aviso Hoje:", avisoHoje.toLocaleString());

  // Agendamento
  if (notifs.umMes && dataFutura(aviso1Mes)) {
    await agendar(
      `${icone} ${evento.nome}`,
      `Falta 1 mês`,
      aviso1Mes,
      evento.id,
    );
  }
  if (notifs.seteDias && dataFutura(aviso7Dias)) {
    await agendar(
      `${icone} ${evento.nome}`,
      `Faltam 7 dias`,
      aviso7Dias,
      evento.id,
    );
  }
  if (notifs.umDia && dataFutura(aviso1Dia)) {
    await agendar(
      `${icone} ${evento.nome}`,
      `É amanhã ⏰`,
      aviso1Dia,
      evento.id,
    );
  }
  if (notifs.hoje && dataFutura(avisoHoje, true)) {
    await agendar(
      `${icone} ${evento.nome}`,
      `É Hoje 🎉`,
      avisoHoje,
      evento.id,
    );
  }
}

// 🔹 VENCIMENTO
export async function agendarVencimento(evento: Evento, diaDoMes: number) {
  await cancelarNotificacoes(evento.id);

  if (!diaDoMes) return;
  console.log("🔥 VENCIMENTO");

  const icone = getIcone(evento);
  const hoje = new Date();

  // 👉 calcula o próximo vencimento UMA VEZ só
  let base = setHorarioPadrao(
    new Date(hoje.getFullYear(), hoje.getMonth(), diaDoMes),
  );

  if (
    base.getDate() < hoje.getDate() ||
    (base.getDate() === hoje.getDate() && base <= hoje)
  ) {
    base.setMonth(base.getMonth() + 1);
  }

  const notifs = evento.notificacoes ?? {
    hoje: true,
    umDia: true,
    tresDias: true,
    seteDias: true,
  };

  // 👉 agora sim: gera 2 meses sem duplicar
  for (let i = 0; i < 2; i++) {
    const vencimento = new Date(base);
    vencimento.setMonth(base.getMonth() + i);

    console.log(`📅 [${evento.nome}] Vencimento base:`, vencimento.toLocaleString());

    const aviso7Dias = criarDataComOffset(vencimento, -7);
    const aviso3Dias = criarDataComOffset(vencimento, -3);
    const aviso1Dia = criarDataComOffset(vencimento, -1);
    const avisoHoje = setHorarioPadrao(new Date(vencimento));

    // 👇 LOG IGUAL AO CICLO
    console.log("7 dias:", aviso7Dias.toLocaleString());
    console.log("3 dias:", aviso3Dias.toLocaleString());
    console.log("1 dia:", aviso1Dia.toLocaleString());
    console.log("Hoje:", avisoHoje.toLocaleString());

    // 👇 opcional (MUITO BOM pra debug)
    console.log("⏰ Agora:", new Date().toLocaleString());

    // Agendamento
    if (notifs.seteDias && dataFutura(aviso7Dias))
      await agendar(
        `${icone} ${evento.nome}`,
        `Vence em 7 dias`,
        aviso7Dias,
        evento.id,
      );

    if (notifs.tresDias && dataFutura(aviso3Dias))
      await agendar(
        `${icone} ${evento.nome}`,
        `Vence em 3 dias`,
        aviso3Dias,
        evento.id,
      );

    if (notifs.umDia && dataFutura(aviso1Dia))
      await agendar(
        `${icone} ${evento.nome}`,
        `Vence amanhã ⚠️`,
        aviso1Dia,
        evento.id,
      );

    if (notifs.hoje && dataFutura(avisoHoje, true))
      await agendar(
        `${icone} ${evento.nome}`,
        `Vence hoje 🔴`,
        avisoHoje,
        evento.id,
      );
  }
}

// 🔹 CICLO - Versão limpa e sem duplicata
export async function agendarCiclo(evento: Evento) {
  const icone = getIcone(evento);
  console.log(`🔥 CICLO - ${evento.nome} (ID: ${evento.id})`);

  await cancelarNotificacoes(evento.id);

  if (!evento.duracaoCiclo || Number(evento.duracaoCiclo) <= 0) return;

  const cicloDias = Number(evento.duracaoCiclo);
  const ultima = evento.dataUltimaOcorrencia
    ? new Date(evento.dataUltimaOcorrencia)
    : new Date();

  ultima.setHours(0, 0, 0, 0);
  let base = new Date(ultima);

  // 🔥 avança até cair no FUTURO
  while (base.getTime() <= Date.now()) {
    base.setDate(base.getDate() + cicloDias);
  }

  base = setHorarioPadrao(base);

  const agora = new Date();
  agora.setHours(0,0,0,0);

  const notifs = evento.notificacoes ?? {
    hoje: true,
    umDia: true,
    tresDias: true,
    seteDias: true,
  };

  // Ciclo atual
  const aviso7Atual = criarDataComOffset(base, -7);
  const aviso3Atual = criarDataComOffset(base, -3);
  const aviso1Atual = criarDataComOffset(base, -1);
  const avisoHojeAtual = setHorarioPadrao(new Date(base));

  console.log("7 dias:", aviso7Atual.toLocaleString());
  console.log("3 dias:", aviso3Atual.toLocaleString());
  console.log("1 dia:", aviso1Atual.toLocaleString());
  console.log("Hoje:", avisoHojeAtual.toLocaleString());

  // Agendamento do ciclo atual (apenas se ainda não passou)
  if (agora.getTime() < avisoHojeAtual.getTime()) {
    console.log("✅ Agendando ciclo atual...");
    if (notifs.seteDias && dataFutura(aviso7Atual))
      await agendar(
        `${icone} ${evento.nome}`,
        `Começa em 7 dias`,
        aviso7Atual,
        evento.id,
      );
    if (notifs.tresDias && dataFutura(aviso3Atual))
      await agendar(
        `${icone} ${evento.nome}`,
        `Faltam 3 dias`,
        aviso3Atual,
        evento.id,
      );
    if (notifs.umDia && dataFutura(aviso1Atual))
      await agendar(
        `${icone} ${evento.nome}`,
        `Começa amanhã ⏰`,
        aviso1Atual,
        evento.id,
      );
    if (notifs.hoje && dataFutura(avisoHojeAtual, true))
      await agendar(
        `${icone} ${evento.nome}`,
        `Começa hoje 🌸`,
        avisoHojeAtual,
        evento.id,
      );
  }

  // 🔥 3 ciclos futuros (resolve tudo)
  for (let i = 1; i <= 2; i++) {
    let proximo = new Date(base);
    proximo.setDate(proximo.getDate() + cicloDias * i);
    proximo = setHorarioPadrao(proximo);

    console.log(`=== CICLO ${i} ===`, proximo.toLocaleString());

    const aviso7 = criarDataComOffset(proximo, -7);
    const aviso3 = criarDataComOffset(proximo, -3);
    const aviso1 = criarDataComOffset(proximo, -1);
    const avisoHoje = setHorarioPadrao(new Date(proximo));

    console.log("7 dias:", aviso7.toLocaleString());
    console.log("3 dias:", aviso3.toLocaleString());
    console.log("1 dia:", aviso1.toLocaleString());
    console.log("Hoje:", avisoHoje.toLocaleString());

    // Agendamento
    if (notifs.seteDias && dataFutura(aviso7))
      await agendar(
        `${icone} ${evento.nome}`,
        `Começa em 7 dias`,
        aviso7,
        evento.id,
      );

    if (notifs.tresDias && dataFutura(aviso3))
      await agendar(
        `${icone} ${evento.nome}`,
        `Faltam 3 dias`,
        aviso3,
        evento.id,
      );

    if (notifs.umDia && dataFutura(aviso1))
      await agendar(
        `${icone} ${evento.nome}`,
        `Começa amanhã ⏰`,
        aviso1,
        evento.id,
      );

    if (notifs.hoje && dataFutura(avisoHoje, true))
      await agendar(
        `${icone} ${evento.nome}`,
        `Começa hoje 🌸`,
        avisoHoje,
        evento.id,
      );
  }
}