import * as Location from 'expo-location';
import { Magnetometer } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';

/* Função auxiliar para calcular ângulo a partir do magnetômetro */
function angleFromMagnetometer(x: number, y: number) {
  let angle = Math.atan2(y, x) * (180 / Math.PI);
  return angle >= 0 ? angle : angle + 360;
}

/* Função para converter ângulo em ponto cardinal */
function getCardinalDirection(angle: number) {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  return directions[Math.round(angle / 45) % 8];
}

export default function CompassApp() {
  const rotation = useRef(new Animated.Value(0)).current;
  const [direction, setDirection] = useState('N');
  const [location, setLocation] = useState<Location.LocationObject | null>(null);

  useEffect(() => {
    // Solicita permissão de localização
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        setLocation(loc);
      }
    })();

    // Configura magnetômetro
    Magnetometer.setUpdateInterval(100);
    const subscription = Magnetometer.addListener((data: { x: number; y: number; z: number }) => {
      const angle = angleFromMagnetometer(data.x, data.y);
      setDirection(getCardinalDirection(angle));

      Animated.timing(rotation, {
        toValue: angle,
        duration: 100,
        useNativeDriver: true,
      }).start();
    });

    return () => subscription.remove();
  }, []);

  const rotate = rotation.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '-360deg'],
  });

  return (
    <View style={styles.container}>
      {/* Imagem de fundo */}
      <Image
        source={require('../assets/images/background.png')} // Verifique nome e caminho
        style={styles.backgroundImage}
      />

      <Text style={styles.title}>🧭 Bússola Digital</Text>

      <View style={styles.compassContainer}>
        <Image
          source={require('../assets/images/compass-base.png')} // Caminho correto
          style={styles.base}
        />

        <Animated.Image
          source={require('../assets/images/compass-needle.png')} // Caminho correto
          style={[styles.needle, { transform: [{ rotate }] }]}
        />
      </View>

      <Text style={styles.direction}>{direction}</Text>

      {location && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📍 Localização Atual</Text>
          <Text style={styles.cardText}>Latitude: {location.coords.latitude.toFixed(6)}</Text>
          <Text style={styles.cardText}>Longitude: {location.coords.longitude.toFixed(6)}</Text>
          <Text style={styles.cardText}>Precisão: {location.coords.accuracy} m</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: 'transparent', // deixa a imagem de fundo visível
  },
  backgroundImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    resizeMode: 'cover', // cobre todo o espaço
    top: 0,
    left: 0,
    zIndex: -1, // garante que fique atrás de tudo
    elevation: -1, // Android
  },
  title: { color: '#ffffff', fontSize: 22, marginBottom: 20 },
  compassContainer: { width: 250, height: 250, justifyContent: 'center', alignItems: 'center' },
  base: { width: 250, height: 250, position: 'absolute' },
  needle: { width: 200, height: 200 },
  direction: { color: '#38bdf8', fontSize: 28, marginTop: 10 },
  card: { marginTop: 20, backgroundColor: '#1e293b', padding: 15, borderRadius: 12, width: '85%' },
  cardTitle: { color: '#ffffff', fontWeight: 'bold', marginBottom: 6 },
  cardText: { color: '#e5e7eb' },
});
