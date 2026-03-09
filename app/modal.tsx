import { Link, router } from 'expo-router';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';

export default function ModalScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Modal</Text>
      <TouchableOpacity onPress={() => router.back()} style={styles.link}>
        <Text style={styles.linkText}>Go back</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#0D0A14',
  },
  title: {
    fontSize: 24,
    color: '#E8D5FF',
    fontFamily: 'Pacifico_400Regular',
    marginBottom: 20,
  },
  link: {
    paddingVertical: 15,
  },
  linkText: {
    color: '#C084FC',
    fontSize: 16,
    fontFamily: 'DancingScript_400Regular',
  },
});
