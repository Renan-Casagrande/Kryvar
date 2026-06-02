import { Modal, View, Text, TouchableOpacity, StyleSheet, Alert, Linking } from "react-native";
import { diasAteProximaData, tempoDecorrido, diasAteProximoVencimento } from "../../helpers/dateUtils";
import { Evento } from "../../context/EventosContext";

type Props = {
  visible: boolean;
  onClose: () => void;
  evento: Evento | null;
  onEdit?: (evento: Evento) => void;
  onDelete?: (evento: Evento) => void;
};

export default function EventoModal({ visible, onClose, evento, onEdit, onDelete }: Props) {
  if (!evento || !visible) return null;

  function confirmarExcluir() {
    if (!evento) return;

    Alert.alert(
      "Excluir evento",
      "Tem certeza que deseja apagar este evento?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Apagar",
          style: "destructive",
          onPress: async () => {            
            onDelete?.(evento);
            onClose();
          }
        },
      ]
    );
  }

  function enviarMensagem() {
    if (!evento) return;

    const mensagem = `Feliz aniversário ${evento.nome}! 🎉🎂`;

    const url = `https://wa.me/?text=${encodeURIComponent(mensagem)}`;

    Linking.openURL(url);
  }

  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.modal}
          onPress={(e) => e.stopPropagation()}
        >
          {/* HEADER */}
          <View style={styles.header}>
            <Text style={styles.nome}>{evento.nome}</Text>

            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.tipo}>
            {evento.tipo === "conta_mensal" && "Conta Mensal"}
            {evento.tipo === "casamento" && "Casamento"}
            {evento.tipo === "aniversario" && "Aniversário"}
            {evento.tipo === "financiamento" && "Financiamento"}
            {evento.tipo === "outro" && "Outro"}
            {evento.tipo === "ciclo" && "Ciclo"}
          </Text>

          <Text style={{ fontSize: 30, textAlign: "center", marginBottom: 20 }}>
              {evento.icone ||
              (evento.tipo === "aniversario" && "🎂") ||
              (evento.tipo === "casamento" && "💍") ||
              (evento.tipo === "financiamento" && "🏦") ||
              (evento.tipo === "conta_mensal" && "🧾") ||
              (evento.tipo === "ciclo" && "🔄") ||
              "📌"}
          </Text>


            {/* 🎂 EVENTOS / CASAMENTO / OUTROS / CICLO*/}
            {evento.data && evento.tipo !== "conta_mensal" && (() => {
              const hoje = new Date();
              const dataOriginal = new Date(evento.data);

              hoje.setHours(0, 0, 0, 0);
              dataOriginal.setHours(0, 0, 0, 0);

              const dataFormatada = dataOriginal.toLocaleDateString("pt-BR");
              const diasFaltando = diasAteProximaData(evento.data);

              // 🔹 Se a data for futura
              const ehFuturo = dataOriginal > hoje;

              let textoTempo = "";

              if (!ehFuturo && (evento.tipo === "casamento" || evento.tipo === "outro")) {
                const tempo = tempoDecorrido(evento.data);

                // Para casamento, exibe "X anos de casados" ou "X meses de casados"
                if (evento.tipo === "casamento") {
                  if (tempo.anos > 0) {
                    textoTempo = `${tempo.anos} ${tempo.anos === 1 ? "ano" : "anos"} de casados`;
                  } else if (tempo.meses > 0) {
                    textoTempo = `${tempo.meses} ${tempo.meses === 1 ? "mês" : "meses"} de casados`;
                  } else {
                    textoTempo = `${tempo.dias} ${tempo.dias === 1 ? "dia" : "dias"} juntos`;
                  }
                }

                // Para "outro", exibe "X anos de [nome do evento]" ou "X meses de [nome do evento]"
                if (evento.tipo === "outro") {
                  if (tempo.anos > 0) {
                    textoTempo = `${tempo.anos} ${tempo.anos === 1 ? "ano" : "anos"} de ${evento.nome}`;
                  } else if (tempo.meses > 0) {
                    textoTempo = `${tempo.meses} ${tempo.meses === 1 ? "mês" : "meses"} de ${evento.nome}`;
                  } else {
                    textoTempo = `${tempo.dias} ${tempo.dias === 1 ? "dia" : "dias"} de ${evento.nome}`;
                  }
                }
              }

              return (
                <>
                  <Text>📅 {dataFormatada}</Text>
                  {textoTempo !== "" && (
                    <Text>
                      {evento.icone ||
                        (evento.tipo === "aniversario" && "🎂") ||
                        (evento.tipo === "casamento" && "💍") ||
                        (evento.tipo === "outro" && "📌") ||
                        "❤️"} {textoTempo}
                    </Text>
                  )}
                  {diasFaltando === 0 ? (
                    <Text style={{ color: '#FF3B30', fontWeight: 'bold' }}>🔥 É HOJE</Text>
                  ) : diasFaltando === 1 ? (
                    <Text style={{ color: '#FF9500', fontWeight: 'bold' }}>⏰ É amanhã</Text>
                  ) : (
                    <Text>⏰ Faltam {diasFaltando} dias</Text>
                  )}
                </>
              );
            })()}

            {/* 🏦 FINANCIAMENTO */}
            {evento.tipo === "financiamento" &&
              evento.dataInicio &&
              evento.dataFinal &&
              (() => {
                const inicio = new Date(evento.dataInicio);
                const fim = new Date(evento.dataFinal);
                const hoje = new Date();

                inicio.setHours(0, 0, 0, 0);
                fim.setHours(0, 0, 0, 0);
                hoje.setHours(0, 0, 0, 0);

                const financiamentoFinalizado = hoje > fim;

                const totalParcelas =
                  (fim.getFullYear() - inicio.getFullYear()) * 12 +
                  (fim.getMonth() - inicio.getMonth()) +
                  1;

                let parcelasPagas =
                  (hoje.getFullYear() - inicio.getFullYear()) * 12 +
                  (hoje.getMonth() - inicio.getMonth());

                if (parcelasPagas < 0) parcelasPagas = 0;
                if (parcelasPagas > totalParcelas)
                  parcelasPagas = totalParcelas;

                const parcelasRestantes = totalParcelas - parcelasPagas;
                const diaVencimento = inicio.getDate();

                return (
                  <>
                    <Text>
                      🟢 {inicio.toLocaleDateString("pt-BR")} → 🔴{" "}
                      {fim.toLocaleDateString("pt-BR")}
                    </Text>

                    <Text style={{ color: "green" }}>
                      ✔ {parcelasPagas} parcelas pagas
                    </Text>

                    <Text style={{ color: "red" }}>
                      ❌ {parcelasRestantes} parcelas restantes
                    </Text>

                    {evento.valor && (
                      <Text>💰 Parcela: R$ {evento.valor}</Text>
                    )}

                    {(() => {
                      const dias = diasAteProximoVencimento(diaVencimento);

                      if (dias === 0) {
                        return <Text style={{ color: '#FF3B30', fontWeight: 'bold' }}>🔴 Vence HOJE</Text>;
                      } else if (dias === 1) {
                        return <Text style={{ color: '#FF9500', fontWeight: 'bold' }}>🟠 Vence amanhã</Text>;
                      } else {
                        return <Text>⏰ Vence em {dias} dias</Text>;
                      }
                    })()}

                    {financiamentoFinalizado && (
                      <Text
                            style={{
                              marginTop: 5,
                              backgroundColor: '#e8e9eb',
                              padding: 10,
                              borderRadius: 8,
                              textAlign: 'center'
                            }}
                          >
                        ✅ Financiamento finalizado! 🏁
                      </Text>
                    )}
                  </>
                );
              })()}

            {/* 🧾 CONTA MENSAL */}
            {evento.tipo === "conta_mensal" && (
              <>
                <Text>📆 Vencimento: dia {evento.diaVencimento}</Text>
                <Text>💰 Valor estimado: R$ {evento.valor}</Text>
                {(() => {
                  const dias = diasAteProximoVencimento(Number(evento.diaVencimento));

                  if (dias === 0) {
                    return <Text style={{ color: '#FF3B30', fontWeight: 'bold' }}>🔴 Vence HOJE</Text>;
                  } else if (dias === 1) {
                    return <Text style={{ color: '#FF9500', fontWeight: 'bold' }}>🟠 Vence amanhã</Text>;
                  } else {
                    return <Text>⏰ Vence em {dias} dias</Text>;
                  }
                })()}
              </>
            )}
           
            {/* 🔄 CICLO */}
            {evento.tipo === "ciclo" && (
              <>
                {evento.apelido && (                  
                    <Text>🤫 Apelido discreto: {evento.apelido}</Text>                  
                )}

                {/* Dados adicionais */}
                <Text>📅 Última ocorrência: {evento.dataUltimaOcorrencia 
                    ? new Date(evento.dataUltimaOcorrencia).toLocaleDateString("pt-BR") 
                    : "Não informada"}
                </Text>

                <Text>🔄 Ciclo: {evento.duracaoCiclo ? `${evento.duracaoCiclo} dias` : "Não informada"}
                </Text>

                <Text>⏳ Período: {evento.duracaoPeriodo ? `${evento.duracaoPeriodo} dias` : "Não informada"}
                </Text>
                
                {/* Texto dinâmico principal - igual aos outros tipos */}
                {(() => {
                  if (!evento.dataUltimaOcorrencia || !evento.duracaoCiclo) {
                    return <Text>Dados do ciclo incompletos</Text>;
                  }

                  const hoje = new Date();
                  hoje.setHours(0,0,0,0);

                  const dataUltima = new Date(evento.dataUltimaOcorrencia);
                  dataUltima.setHours(0,0,0,0);

                  // quantos dias passaram desde a última ocorrência
                  const diasDesdeUltima = Math.floor(
                    (hoje.getTime() - dataUltima.getTime()) / (1000 * 60 * 60 * 24)
                  );
                  
                  if (diasDesdeUltima < 0) {
                    return (
                      <Text>
                        ⏰ Começa em {Math.abs(diasDesdeUltima)} dias
                      </Text>
                    );
                  }
                  // quantos ciclos completos já passaram
                  const ciclosPassados = Math.floor(diasDesdeUltima / evento.duracaoCiclo);

                  // recalcula a última ocorrência real
                  const ultimaReal = new Date(dataUltima);
                  if (ciclosPassados > 0) {
                    ultimaReal.setDate(
                      ultimaReal.getDate() + ciclosPassados * evento.duracaoCiclo
                    );
                  }

                  // próxima ocorrência
                  const dataProxima = new Date(ultimaReal);
                  dataProxima.setDate(dataProxima.getDate() + evento.duracaoCiclo);

                  // dias restantes
                  const diasParaProximo = Math.floor(
                    (dataProxima.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24)
                  );

                  // dia atual dentro do ciclo
                  const diaAtualCiclo = ((diasDesdeUltima % evento.duracaoCiclo) + evento.duracaoCiclo) % evento.duracaoCiclo;                  

                  let textoPrincipal = "";
                  let emoji = "";

                  if (diasParaProximo === evento.duracaoCiclo) {
                    emoji = "🔥";
                    textoPrincipal = "Começa HOJE";
                  } 
                  else if (diasParaProximo === 1) {
                    emoji = "⏰";
                    textoPrincipal = "Começa amanhã";
                  } 
                  else {
                    emoji = "⏰";
                    textoPrincipal = `Próximo em ${diasParaProximo} dias`;
                  }

                  return (
                    <>
                      <Text
                        style={[
                          (diaAtualCiclo === 0 || diasParaProximo === 1) && {
                            color: diaAtualCiclo === 0 ? '#FF3B30' : '#FF9500',
                            fontWeight: 'bold'
                          }
                        ]}
                      >
                        {emoji} {textoPrincipal}
                      </Text>

                      {/* Mostrar fase do ciclo ou dia do período */}
                      {evento.duracaoPeriodo && evento.duracaoCiclo && (
                        <>
                          <Text
                            style={{
                              marginTop: 5,
                              backgroundColor: '#f5dfdf',
                              padding: 10,
                              borderRadius: 8,
                              textAlign: 'center'
                            }}
                          >
                            {(() => {

                              // 🩸 PERÍODO
                              if (diaAtualCiclo < evento.duracaoPeriodo) {
                                if (diaAtualCiclo + 1 === evento.duracaoPeriodo) {
                                  return `🔴 Último dia (${diaAtualCiclo + 1} de ${evento.duracaoPeriodo})`;
                                }
                                return `🩸 Dia ${diaAtualCiclo + 1} de ${evento.duracaoPeriodo}`;
                              }

                              // 🌿 FASE FOLICULAR
                              if (diaAtualCiclo < evento.duracaoCiclo - 16) {
                                return "🌿 Fase folicular";
                              }

                              // 🌸 FASE FÉRTIL
                              if (diaAtualCiclo >= evento.duracaoCiclo - 16 && diaAtualCiclo < evento.duracaoCiclo - 14) {
                                return "🌸 Janela fértil";
                              }

                              // 🥚 OVULAÇÃO
                              if (diaAtualCiclo === evento.duracaoCiclo - 14) {
                                return "🥚 Ovulação provável";
                              }

                              // 🌙 FASE LÚTEA
                              return "🌙 Fase lútea";

                            })()}
                          </Text>

                          <Text
                            style={{
                              fontSize: 10,
                              color: "#888",
                              textAlign: "right",
                              marginTop: 3
                            }}
                          >
                            ⚠️ Previsão baseada na média do ciclo
                          </Text>
                        </>
                      )}
                    </>
                  );
                })()}           
              </>
            )}      

            {/* OBSERVAÇÕES */}
            {evento.observacoes ? (
              <View style={styles.obsBox}>
                <Text>Obs: {evento.observacoes}</Text>
              </View>
            ) : (
              <Text style={styles.semObs}>Sem observações</Text>
            )}

            {/* BOTÃO WHATSAPP - apenas para aniversários */}
            {evento.tipo === "aniversario" && evento.data &&
            diasAteProximaData(evento.data) === 0 && (
              <TouchableOpacity
                style={styles.botaoWhatsapp}
                onPress={enviarMensagem}
              >
                <Text style={styles.botaoWhatsappTexto}>
                  💬 Enviar mensagem de aniversário
                </Text>
              </TouchableOpacity>
            )}

          <View style={styles.actions}>
            <TouchableOpacity
              onPress={() => onEdit?.(evento)}
              style={styles.iconAction}
            >
              <Text style={styles.iconEdit}>✏️</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={confirmarExcluir}
              style={styles.iconAction}
            >
              <Text style={styles.iconDelete}>🗑️</Text>
            </TouchableOpacity>
          </View>

        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    width: "85%",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  nome: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 4,
  },
  closeButton: {
    position: "absolute",
    right: 0,
    top: 0,
    padding: 6,
  },
  closeText: {
    fontSize: 22,
    fontWeight: "600", 
    color: "#333",
  },
  tipo: {
    textAlign: "center",
    color: "#666",
    marginBottom: 5,
    marginTop: 5,
  },
  obsBox: {
    backgroundColor: "#f5f5f5",
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  semObs: {
    marginTop: 10,
    color: "#999",
    fontStyle: "italic",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
  },
  iconAction: {
    marginLeft: 18,
  },
  iconEdit: {
  fontSize: 22,
  },

  iconDelete: {
    fontSize: 22,
  },
  actionButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginHorizontal: 5,
  },  
  botaoWhatsapp: {
    backgroundColor: "#25D366",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 15,
  },

  botaoWhatsappTexto: {
    color: "#fff",
    fontWeight: "bold",
  },
});
