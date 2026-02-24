import { Modal, View, Text, TouchableOpacity, StyleSheet, TouchableWithoutFeedback, Alert } from "react-native";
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
          onPress: () => {
            onDelete?.(evento);
            onClose();
          },
        },
      ]
    );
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
            {evento.tipo === "conta_mensal" && "Conta mensal"}
            {evento.tipo === "casamento" && "Casamento"}
            {evento.tipo === "aniversario" && "Aniversário"}
            {evento.tipo === "financiamento" && "Financiamento"}
            {evento.tipo === "outro" && "Outro"}
          </Text>

          <Text style={{ fontSize: 30, textAlign: "center", marginBottom: 20 }}>
              {evento.icone ||
              (evento.tipo === "aniversario" && "🎂") ||
              (evento.tipo === "casamento" && "💍") ||
              (evento.tipo === "financiamento" && "🏦") ||
              (evento.tipo === "conta_mensal" && "🧾") ||
              "📌"}
          </Text>


            {/* 🎂 EVENTOS / CASAMENTO / OUTROS */}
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

                if (evento.tipo === "casamento") {
                  if (tempo.anos > 0) {
                    textoTempo = `${tempo.anos} ${tempo.anos === 1 ? "ano" : "anos"} de casados`;
                  } else if (tempo.meses > 0) {
                    textoTempo = `${tempo.meses} ${tempo.meses === 1 ? "mês" : "meses"} de casados`;
                  } else {
                    textoTempo = `${tempo.dias} ${tempo.dias === 1 ? "dia" : "dias"} juntos`;
                  }
                }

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
                    <Text style={{ marginTop: 4 }}>
                      ❤️ {textoTempo}
                    </Text>
                  )}
                  {diasFaltando === 0 ? (
                    <Text>🔥 É HOJE</Text>
                  ) : diasFaltando === 1 ? (
                    <Text>⏰ É amanhã</Text>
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

                    {(() => {
                      const dias = diasAteProximoVencimento(diaVencimento);

                      if (dias === 0) {
                        return <Text>🔴 Vence HOJE</Text>;
                      } else if (dias === 1) {
                        return <Text>🟠 Vence amanhã</Text>;
                      } else {
                        return <Text>⏰ Vence em {dias} dias</Text>;
                      }
                    })()}
                  </>
                );
              })()}

            {/* 🧾 CONTA MENSAL */}
            {evento.tipo === "conta_mensal" && (
              <>
                <Text>📆 Vencimento: dia {evento.diaVencimento}</Text>
                <Text>💰 Valor: R$ {evento.valor}</Text>
                {(() => {
                  const dias = diasAteProximoVencimento(Number(evento.diaVencimento));

                  if (dias === 0) {
                    return <Text>🔴 Vence HOJE</Text>;
                  } else if (dias === 1) {
                    return <Text>🟠 Vence amanhã</Text>;
                  } else {
                    return <Text>⏰ Vence em {dias} dias</Text>;
                  }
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
});
