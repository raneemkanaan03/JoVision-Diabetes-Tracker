
import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  FlatList,
  Alert,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Task43() {
  const [reading, setReading] = useState('');
  const [readings, setReadings] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [assessment, setAssessment] = useState(null);

  useEffect(() => {
    loadReadings();
  }, []);

  useEffect(() => {
    if (loaded) {
      saveReadings();
    }
  }, [readings, loaded]);

  async function loadReadings() {
    try {
      const data = await AsyncStorage.getItem('readings');

      if (data !== null) {
        setReadings(JSON.parse(data));
      }

      setLoaded(true);
    } catch (error) {
      Alert.alert('Error', 'Could not load readings');
    }
  }

  async function saveReadings() {
    try {
      await AsyncStorage.setItem('readings', JSON.stringify(readings));
    } catch (error) {
      Alert.alert('Error', 'Could not save readings');
    }
  }

  function addReading() {
    const value = Number(reading);

    if (
      reading.trim() === '' ||
      !Number.isFinite(value) ||
      value < 20 ||
      value > 600
    ) {
      Alert.alert('Invalid reading', 'Enter a number between 20 and 600');
      return;
    }

    const newReading = {
      id: Date.now().toString(),
      value: value,
      date: new Date().toLocaleString(),
    };

    setReadings(previous => [newReading, ...previous]);
    setReading('');
  }

  function deleteReading(id) {
    setReadings(previous => previous.filter(item => item.id !== id));
  }

  function clearAll() {
    Alert.alert(
      'Clear All',
      'Are you sure you want to delete all readings?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => setReadings([]),
        },
      ],
    );
  }

  async function getAssessment() {
    if (readings.length === 0) {
      Alert.alert('Error', 'Add readings first');
      return;
    }

    setLoading(true);

    try {
      const values = readings.map(item => item.value);

      const response = await fetch(
        'http://10.0.2.2:5000/assess',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            readings: values,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      setAssessment(data);
      setModalVisible(true);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  }

  function getColor(value) {
    if (value > 180) {
      return 'red';
    }

    if (value < 70) {
      return 'orange';
    }

    return 'green';
  }

  function getStatus(value) {
    if (value > 180) {
      return 'High';
    }

    if (value < 70) {
      return 'Low';
    }

    return 'Normal';
  }

  function getRiskColor(risk) {
    if (risk === 'High') {
      return 'red';
    }

    if (risk === 'Moderate') {
      return 'orange';
    }

    return 'green';
  }

  const total = readings.length;

  const average = total > 0
    ? (readings.reduce((sum, item) => sum + item.value, 0) / total).toFixed(1)
    : 0;

  const latest = total > 0 ? readings[0].value : '-';

  const highest = total > 0
    ? Math.max(...readings.map(item => item.value))
    : 0;

  const lowest = total > 0
    ? Math.min(...readings.map(item => item.value))
    : 0;

  const highCount = readings.filter(item => item.value > 180).length;

  const lowCount = readings.filter(item => item.value < 70).length;

  const normalCount = readings.filter(
    item => item.value >= 70 && item.value <= 180,
  ).length;

  const normalPercentage = total > 0
    ? ((normalCount / total) * 100).toFixed(1)
    : 0;

  const lastSeven = readings.slice(0, 7);

  const maxValue = lastSeven.length > 0
    ? Math.max(...lastSeven.map(item => item.value))
    : 1;

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={readings}
        keyExtractor={item => item.id}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <Text style={styles.title}>Diabetes Tracker</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter mg/dL reading"
              placeholderTextColor="gray"
              keyboardType="decimal-pad"
              value={reading}
              onChangeText={text => setReading(text.replace(/[^0-9.]/g, ''))}
            />

            <Button
              title="Submit"
              onPress={addReading}
              disabled={!loaded}
            />

            <View style={styles.summary}>
              <View style={styles.summaryItem}>
                <Text style={styles.label}>Total</Text>
                <Text style={styles.number}>{total}</Text>
              </View>

              <View style={styles.summaryItem}>
                <Text style={styles.label}>Average</Text>
                <Text style={styles.number}>{average}</Text>
              </View>

              <View style={styles.summaryItem}>
                <Text style={styles.label}>Latest</Text>
                <Text style={styles.number}>{latest}</Text>
              </View>
            </View>

            <View style={styles.panel}>
              <Text style={styles.heading}>Statistics</Text>

              <Text style={styles.stat}>Highest: {highest} mg/dL</Text>
              <Text style={styles.stat}>Lowest: {lowest} mg/dL</Text>
              <Text style={styles.stat}>High readings: {highCount}</Text>
              <Text style={styles.stat}>Low readings: {lowCount}</Text>
              <Text style={styles.stat}>
                Normal percentage: {normalPercentage}%
              </Text>
            </View>

            <View style={styles.panel}>
              <Text style={styles.heading}>Last 7 Readings</Text>

              {lastSeven.length === 0 && (
                <Text style={styles.empty}>No readings yet</Text>
              )}

              {lastSeven.map(item => (
                <View key={item.id} style={styles.chartRow}>
                  <View
                    style={[
                      styles.bar,
                      {
                        width: (item.value / maxValue) * 180,
                        backgroundColor: getColor(item.value),
                      },
                    ]}
                  />

                  <Text style={styles.barText}>{item.value}</Text>
                </View>
              ))}
            </View>

            <View style={styles.clearButton}>
              <Button
                title="Clear All"
                color="red"
                onPress={clearAll}
                disabled={!loaded || total === 0}
              />
            </View>

            <View style={styles.assessButton}>
              <Button
                title="Get AI Assessment"
                onPress={getAssessment}
                disabled={!loaded || loading || total === 0}
              />
            </View>

            {loading && (
              <ActivityIndicator
                size="large"
                color="#163b57"
                style={styles.loader}
              />
            )}

            <Text style={styles.heading}>Readings History</Text>
          </View>
        }
        renderItem={({item}) => (
          <View style={styles.card}>
            <View style={styles.details}>
              <Text style={styles.value}>{item.value} mg/dL</Text>
              <Text style={styles.date}>{item.date}</Text>

              <Text
                style={[
                  styles.badge,
                  {backgroundColor: getColor(item.value)},
                ]}>
                {getStatus(item.value)}
              </Text>
            </View>

            <TouchableOpacity onPress={() => deleteReading(item.id)}>
              <Text style={styles.delete}>🗑️</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No readings yet</Text>
        }
        ListFooterComponent={
          <Text style={styles.note}>
            This app does not provide medical advice.
          </Text>
        }
      />

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackground}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>AI Risk Assessment</Text>

            {assessment && (
              <>
                <Text
                  style={[
                    styles.riskLevel,
                    {backgroundColor: getRiskColor(assessment.risk_level)},
                  ]}>
                  {assessment.risk_level} Risk
                </Text>

                <Text style={styles.modalText}>
                  Mean: {assessment.mean}
                </Text>

                <Text style={styles.modalText}>
                  Standard Deviation: {assessment.standard_deviation}
                </Text>

                <Text style={styles.modalText}>
                  High Readings: {assessment.high_percentage}%
                </Text>

                <Text style={styles.modalText}>
                  Low Readings: {assessment.low_percentage}%
                </Text>

                <Text style={styles.modalHeading}>Explanation</Text>

                <Text style={styles.modalText}>
                  {assessment.explanation}
                </Text>

                <Text style={styles.modalHeading}>Recommendation</Text>

                <Text style={styles.modalText}>
                  {assessment.recommendation}
                </Text>
              </>
            )}

            <Text style={styles.disclaimer}>
              This result is for educational purposes only and is not medical advice.
            </Text>

            <Button
              title="Close"
              onPress={() => setModalVisible(false)}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f7fa',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#163b57',
    textAlign: 'center',
    marginBottom: 25,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cccccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: 'black',
    backgroundColor: 'white',
    marginBottom: 12,
  },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginVertical: 20,
  },
  summaryItem: {
    alignItems: 'center',
  },
  label: {
    fontSize: 14,
    color: 'gray',
  },
  number: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#163b57',
  },
  heading: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'black',
    marginBottom: 12,
  },
  panel: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
  },
  stat: {
    fontSize: 16,
    color: 'black',
    marginBottom: 7,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  bar: {
    height: 20,
    borderRadius: 4,
  },
  barText: {
    color: 'black',
    marginLeft: 10,
    fontSize: 14,
  },
  clearButton: {
    marginBottom: 12,
  },
  assessButton: {
    marginBottom: 15,
  },
  loader: {
    marginVertical: 15,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  details: {
    flex: 1,
  },
  value: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'black',
  },
  date: {
    fontSize: 13,
    color: 'gray',
    marginVertical: 5,
  },
  badge: {
    color: 'white',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 5,
  },
  delete: {
    fontSize: 23,
  },
  empty: {
    textAlign: 'center',
    color: 'gray',
    marginTop: 10,
  },
  note: {
    fontSize: 12,
    color: 'gray',
    textAlign: 'center',
    marginVertical: 15,
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    maxHeight: '90%',
  },
  modalTitle: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#163b57',
    textAlign: 'center',
    marginBottom: 20,
  },
  riskLevel: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  modalText: {
    fontSize: 15,
    color: 'black',
    marginBottom: 12,
  },
  modalHeading: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#163b57',
    marginTop: 10,
    marginBottom: 5,
  },
  disclaimer: {
    fontSize: 12,
    color: 'gray',
    marginVertical: 15,
    textAlign: 'center',
  },
});
