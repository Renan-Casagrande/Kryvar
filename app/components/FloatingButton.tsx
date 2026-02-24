import { TouchableOpacity, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';

export default function FloatingButton() {
  const router = useRouter();

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={() => router.push('/add')}
    >
      <Text style={styles.plus}>＋</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    bottom: 25,
    right: 25,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
  },
  plus: {
    color: '#fff',
    fontSize: 30,
    fontWeight: 'bold',
  },
});