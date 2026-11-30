/**
 * SkyShelter V2.0 - Firmware ESP8266 Terintegrasi dengan PCB Riil
 * (atap_jemursn_elmech_ready)
 *
 * Pemetaan Pin PCB:
 * - D0: /SENS_PWR  -> VCC Modul Sensor Hujan & LDR (Aktifkan HIGH)
 * - D1: /MOT_IA    -> Driver L9110S A-IA (Arah Menutup Atap)
 * - D2: /MOT_IB    -> Driver L9110S A-IB (Arah Membuka Atap)
 * - D3: /LIM_CLOSE -> Limit Switch Tutup J12 (INPUT_PULLUP: LOW = Tertutup
 * Penuh)
 * - D4: /BTN_MODE  -> Tombol Fisik Mode SW1 (INPUT_PULLUP)
 * - D5: /LDR_D0    -> Sensor Cahaya LDR J9 (Gelap = HIGH, Terang = LOW)
 * - D6: /LIM_OPEN  -> Limit Switch Buka J11 (INPUT_PULLUP: LOW = Terbuka Penuh)
 * - D7: /RAIN_D0   -> Sensor Hujan J8 (Hujan = LOW, Kering = HIGH)
 * - A0: Sensor Hujan Analog (Opsional)
 */

#include <ArduinoJson.h>
#include <ESP8266WiFi.h>
#include <PubSubClient.h>

// ================= KONFIGURASI WIFI & MQTT =================
const char *WIFI_SSID = "Redmi Note 13 5G";
const char *WIFI_PASS = "loremipsum";

const char *MQTT_BROKER = "broker.emqx.io";
const int MQTT_PORT = 1883;
const char *MQTT_USER = "";
const char *MQTT_PASS = "";
const char *DEVICE_ID = "roof-001";

// ================= DEFINISI PIN SESUAI PCB =================
const int pinSensPwr = D0;    // Jalur /SENS_PWR untuk VCC Modul Hujan & LDR
const int pinMotorTutup = D1; // /MOT_IA -> L9110S A-IA (Arah Menutup)
const int pinMotorBuka = D2;  // /MOT_IB -> L9110S A-IB (Arah Membuka)
const int pinLimitTutup =
    D3;                      // /LIM_CLOSE (J12) -> Tertekan saat tertutup penuh
const int pinBtnMode = D4;   // /BTN_MODE (SW1) -> Tombol Mode Manual
const int pinSensorLDR = D5; // /LDR_D0 (J9) -> Gelap = HIGH, Terang = LOW
const int pinLimitBuka = D6; // /LIM_OPEN (J11) -> Tertekan saat terbuka penuh
const int pinSensorHujan = D7; // /RAIN_D0 (J8) -> Hujan = LOW, Kering = HIGH
const int pinAnalogHujan = A0; // Pembacaan level analog presipitasi

// Pengaman waktu maksimal motor berjalan (15 detik) agar driver L9110S tidak
// panas jika macet
const unsigned long MAX_MOTOR_TIME = 15000;
unsigned long waktuMulaiMotor = 0;

// ================= OBJEK & VARIABEL GLOBAL =================
WiFiClient espClient;
PubSubClient mqttClient(espClient);

String currentRoofStatus = "closed"; // "open" atau "closed"
String currentMode = "auto";         // "auto" atau "manual"
String targetRoofAction = "idle";    // "idle", "opening", "closing"
String lastTimedOutAction = "";      // Mencegah retry loop setelah timeout
String pendingCommandId = "";

int prevLimitTutup = -1;
int prevLimitBuka = -1;
int stableLimitTutup = HIGH;
int stableLimitBuka = HIGH;
int lastRawLimitTutup = HIGH;
int lastRawLimitBuka = HIGH;
unsigned long lastDebounceTutup = 0;
unsigned long lastDebounceBuka = 0;
const unsigned long LIMIT_DEBOUNCE_MS = 50;

// Filter kestabilan sensor (1.5 detik) agar bayangan tangan saat tes tidak membalik arah
bool lastRawShouldClose = false;
unsigned long sensorStableSince = 0;
const unsigned long SENSOR_STABLE_MS = 1500;

unsigned long lastTelemetryTime = 0;
unsigned long lastHeartbeatTime = 0;
unsigned long lastBtnCheckTime = 0;
const unsigned long TELEMETRY_INTERVAL = 3000; // Kirim telemetri setiap 3 detik
const unsigned long HEARTBEAT_INTERVAL =
    10000; // Kirim heartbeat setiap 10 detik

// ================= MOTOR CONTROL ===========================
void stopMotor() {
  digitalWrite(pinMotorTutup, LOW);
  digitalWrite(pinMotorBuka, LOW);
}

void sendCommandAck(String status, String detail) {
  if (pendingCommandId != "") {
    StaticJsonDocument<256> ack;
    ack["command_id"] = pendingCommandId;
    ack["status"] = status;
    ack["roof_status"] = currentRoofStatus;
    ack["detail"] = detail;

    char ackBuffer[256];
    serializeJson(ack, ackBuffer);
    String ackTopic = String("atap/") + DEVICE_ID + "/command_ack";
    mqttClient.publish(ackTopic.c_str(), ackBuffer);
    Serial.print("[ACK] Dikirim: ");
    Serial.println(ackBuffer);

    pendingCommandId = "";
  }
}

void updateLimitSwitches() {
  unsigned long now = millis();
  int rawTutup = digitalRead(pinLimitTutup);
  int rawBuka = digitalRead(pinLimitBuka);

  if (rawTutup != lastRawLimitTutup) {
    lastDebounceTutup = now;
    lastRawLimitTutup = rawTutup;
  }
  if ((now - lastDebounceTutup) >= LIMIT_DEBOUNCE_MS) {
    stableLimitTutup = rawTutup;
  }

  if (rawBuka != lastRawLimitBuka) {
    lastDebounceBuka = now;
    lastRawLimitBuka = rawBuka;
  }
  if ((now - lastDebounceBuka) >= LIMIT_DEBOUNCE_MS) {
    stableLimitBuka = rawBuka;
  }

  // Log perubahan status limit switch yang sudah bersih dari bouncing
  if (stableLimitTutup != prevLimitTutup || stableLimitBuka != prevLimitBuka) {
    prevLimitTutup = stableLimitTutup;
    prevLimitBuka = stableLimitBuka;
    Serial.print("[LIMIT] D3(Tutup)=");
    Serial.print(stableLimitTutup == LOW ? "TERTEKAN(LOW)" : "LEPAS(HIGH)");
    Serial.print(" | D6(Buka)=");
    Serial.println(stableLimitBuka == LOW ? "TERTEKAN(LOW)" : "LEPAS(HIGH)");
  }
}

void processMotor() {
  updateLimitSwitches();
  int limitTutup = stableLimitTutup;
  int limitBuka = stableLimitBuka;

  if (targetRoofAction == "closing") {
    // Cek batas waktu (timeout) 15 detik demi keamanan motor
    if (millis() - waktuMulaiMotor >= MAX_MOTOR_TIME) {
      Serial.println("[TIMEOUT] Motor menutup berhenti otomatis setelah 15 detik.");
      stopMotor();
      lastTimedOutAction = "closing";
      targetRoofAction = "idle";
      sendCommandAck(
          "failed",
          "Timeout: Atap belum menyentuh limit tutup dalam 15 detik.");
      return;
    }

    // Jika limit tutup belum tertekan (HIGH), motor terus jalan menutup
    if (limitTutup == HIGH) {
      digitalWrite(pinMotorTutup, HIGH);
      digitalWrite(pinMotorBuka, LOW);
    } else {
      // Limit switch tutup tertekan (LOW) -> berhenti
      stopMotor();
      targetRoofAction = "idle";
      lastTimedOutAction = "";
      currentRoofStatus = "closed";
      Serial.println(
          "[MOTOR] Atap TERTUTUP PENUH (Limit switch tutup tertekan).");
      sendCommandAck("succeeded", "Atap telah tertutup rapat.");
    }
  } else if (targetRoofAction == "opening") {
    // Cek batas waktu (timeout) 15 detik demi keamanan motor
    if (millis() - waktuMulaiMotor >= MAX_MOTOR_TIME) {
      Serial.println("[TIMEOUT] Motor membuka berhenti otomatis setelah 15 detik.");
      stopMotor();
      lastTimedOutAction = "opening";
      targetRoofAction = "idle";
      sendCommandAck(
          "failed", "Timeout: Atap belum menyentuh limit buka dalam 15 detik.");
      return;
    }

    // Jika limit buka belum tertekan (HIGH), motor terus jalan membuka
    if (limitBuka == HIGH) {
      digitalWrite(pinMotorTutup, LOW);
      digitalWrite(pinMotorBuka, HIGH);
    } else {
      // Limit switch buka tertekan (LOW) -> berhenti
      stopMotor();
      targetRoofAction = "idle";
      lastTimedOutAction = "";
      currentRoofStatus = "open";
      Serial.println(
          "[MOTOR] Atap TERBUKA PENUH (Limit switch buka tertekan).");
      sendCommandAck("succeeded", "Atap telah terbuka penuh.");
    }
  } else {
    stopMotor();
  }
}

// ================= MQTT CALLBACK ===========================
void mqttCallback(char *topic, byte *payload, unsigned int length) {
  String message = "";
  for (unsigned int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  Serial.print("[MQTT] Diterima [");
  Serial.print(topic);
  Serial.print("]: ");
  Serial.println(message);

  String commandTopic = String("atap/") + DEVICE_ID + "/command";
  String modeTopic = String("atap/") + DEVICE_ID + "/mode";

  // 1. Tangani Perintah Kendali Buka/Tutup
  if (String(topic) == commandTopic) {
    StaticJsonDocument<256> doc;
    DeserializationError error = deserializeJson(doc, message);
    if (!error) {
      const char *cmd = doc["command"];
      const char *cmdId = doc["command_id"];
      pendingCommandId = cmdId ? String(cmdId) : "";

      int statusHujan = digitalRead(pinSensorHujan);

      if (String(cmd) == "open") {
        // Safety Lock: Jika sensor hujan mendeteksi air (LOW), tolak perintah
        // membuka!
        if (statusHujan == LOW) {
          Serial.println(
              "[SAFETY LOCK] Ditolak buka karena sensor mendeteksi hujan!");
          sendCommandAck("failed",
                         "Kunci keselamatan aktif: sensor mendeteksi hujan.");
          return;
        }

        // Cek jika sudah terbuka penuh
        if (digitalRead(pinLimitBuka) == LOW) {
          Serial.println("[MOTOR] Atap sudah berada di posisi terbuka penuh.");
          currentRoofStatus = "open";
          sendCommandAck("succeeded", "Atap sudah dalam posisi terbuka.");
          return;
        }

        Serial.println("[COMMAND] Membuka atap...");
        lastTimedOutAction = "";
        targetRoofAction = "opening";
        waktuMulaiMotor = millis();
      } else if (String(cmd) == "close") {
        // Cek jika sudah tertutup penuh
        if (digitalRead(pinLimitTutup) == LOW) {
          Serial.println("[MOTOR] Atap sudah berada di posisi tertutup penuh.");
          currentRoofStatus = "closed";
          sendCommandAck("succeeded", "Atap sudah dalam posisi tertutup.");
          return;
        }

        Serial.println("[COMMAND] Menutup atap...");
        lastTimedOutAction = "";
        targetRoofAction = "closing";
        waktuMulaiMotor = millis();
      }
    }
  }

  // 2. Tangani Pergantian Mode (auto / manual) dari Web
  if (String(topic) == modeTopic) {
    StaticJsonDocument<128> doc;
    if (!deserializeJson(doc, message)) {
      const char *mode = doc["mode"];
      if (mode != NULL) {
        currentMode = String(mode);
        Serial.print("[MODE] Berubah ke: ");
        Serial.println(currentMode);
      }
    }
  }
}

// ================= KONEKSI JARINGAN ========================
void setupWiFi() {
  delay(10);
  Serial.println();
  Serial.print("Menghubungkan ke WiFi ");
  Serial.println(WIFI_SSID);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("");
  Serial.println("WiFi terhubung!");
  Serial.print("IP Address ESP8266: ");
  Serial.println(WiFi.localIP());
}

void reconnectMQTT() {
  while (!mqttClient.connected()) {
    Serial.print("Menghubungkan ke Broker MQTT...");
    String clientId =
        "ESP8266-" + String(DEVICE_ID) + "-" + String(random(0xffff), HEX);

    bool connected = false;
    if (strlen(MQTT_USER) > 0) {
      connected = mqttClient.connect(clientId.c_str(), MQTT_USER, MQTT_PASS);
    } else {
      connected = mqttClient.connect(clientId.c_str());
    }

    if (connected) {
      Serial.println(" Terhubung!");

      String commandTopic = String("atap/") + DEVICE_ID + "/command";
      String modeTopic = String("atap/") + DEVICE_ID + "/mode";
      mqttClient.subscribe(commandTopic.c_str());
      mqttClient.subscribe(modeTopic.c_str());

      Serial.print("Subscribed ke: ");
      Serial.println(commandTopic);
    } else {
      Serial.print(" Gagal, rc=");
      Serial.print(mqttClient.state());
      Serial.println(". Coba lagi dalam 5 detik...");
      delay(5000);
    }
  }
}

// ================= TELEMETRI & HEARTBEAT ===================
void sendTelemetry() {
  int statusHujan = digitalRead(pinSensorHujan);
  int statusCahaya = digitalRead(pinSensorLDR);
  bool rainDetected = (statusHujan == LOW);

  int analogVal = analogRead(pinAnalogHujan);
  // Estimasi lux dari LDR D5 (Terang = 650 lux, Gelap = 80 lux)
  float lightLux = (statusCahaya == LOW) ? 650.0 : 80.0;

  StaticJsonDocument<256> doc;
  doc["rain_detected"] = rainDetected;
  doc["rain_analog"] = analogVal;
  doc["light_lux"] = lightLux;
  doc["temperature"] = 29.0;
  doc["humidity"] = 65.0;

  char buffer[256];
  serializeJson(doc, buffer);

  String topic = String("atap/") + DEVICE_ID + "/sensors";
  mqttClient.publish(topic.c_str(), buffer);
  Serial.print("[TELEMETRY] ");
  Serial.println(buffer);
}

void sendHeartbeat() {
  // Update status atap terkini berdasarkan limit switch riil
  if (digitalRead(pinLimitTutup) == LOW) {
    currentRoofStatus = "closed";
  } else if (digitalRead(pinLimitBuka) == LOW) {
    currentRoofStatus = "open";
  }

  StaticJsonDocument<128> doc;
  doc["roof_status"] = currentRoofStatus;
  doc["mode"] = currentMode;
  doc["rssi"] = WiFi.RSSI();

  char buffer[128];
  serializeJson(doc, buffer);

  String topic = String("atap/") + DEVICE_ID + "/status";
  mqttClient.publish(topic.c_str(), buffer);
  Serial.print("[HEARTBEAT] ");
  Serial.println(buffer);
}

// ================= TOMBOL MODE FISIK (SW1) =================
void checkPhysicalButton() {
  if (millis() - lastBtnCheckTime > 250) {
    if (digitalRead(pinBtnMode) == LOW) { // Tombol SW1 tertekan
      lastBtnCheckTime = millis();
      currentMode = (currentMode == "auto") ? "manual" : "auto";
      Serial.print("[TOMBOL FISIK] Mode berganti ke: ");
      Serial.println(currentMode);
      sendHeartbeat(); // Segera beri tahu web perubahan mode
    }
  }
}

// ================= SETUP & LOOP =============================
void setup() {
  Serial.begin(115200);

  // 1. Inisialisasi Jalur Daya Sensor PCB (SENS_PWR)
  pinMode(pinSensPwr, OUTPUT);
  digitalWrite(pinSensPwr, HIGH); // Nyalakan VCC modul sensor hujan & LDR

  // 2. Konfigurasi Pin Sensor & Motor
  pinMode(pinSensorHujan, INPUT);
  pinMode(pinSensorLDR, INPUT);
  pinMode(pinMotorTutup, OUTPUT);
  pinMode(pinMotorBuka, OUTPUT);

  // 3. Konfigurasi Limit Switch & Tombol Mode (INPUT_PULLUP)
  pinMode(pinLimitTutup, INPUT_PULLUP);
  pinMode(pinLimitBuka, INPUT_PULLUP);
  pinMode(pinBtnMode, INPUT_PULLUP);

  stopMotor();
  delay(200); // Tunggu sensor stabil setelah diberi daya

  // 4. Deteksi Posisi Awal Atap dari Limit Switch
  if (digitalRead(pinLimitTutup) == LOW) {
    currentRoofStatus = "closed";
  } else if (digitalRead(pinLimitBuka) == LOW) {
    currentRoofStatus = "open";
  }

  // 5. Inisialisasi Jaringan
  setupWiFi();
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback(mqttCallback);
}

void loop() {
  if (!mqttClient.connected()) {
    reconnectMQTT();
  }
  mqttClient.loop();

  // 1. Jalankan proses pergerakan motor & pengaman limit switch
  processMotor();

  // 2. Cek tombol fisik pergantian mode (SW1)
  checkPhysicalButton();

  // 3. Logika Otomatisasi (Auto Mode) dengan filter kestabilan 1.5 detik
  if (currentMode == "auto" && targetRoofAction == "idle") {
    int statusHujan = digitalRead(pinSensorHujan);
    int statusCahaya = digitalRead(pinSensorLDR);
    bool shouldClose = (statusHujan == LOW || statusCahaya == HIGH);

    if (shouldClose != lastRawShouldClose) {
      lastRawShouldClose = shouldClose;
      sensorStableSince = millis();
    }

    if ((millis() - sensorStableSince) >= SENSOR_STABLE_MS) {
      if (shouldClose) {
        // Kondisi Hujan (LOW) ATAU Gelap/Malam (HIGH) -> Atap Menutup
        if (lastTimedOutAction == "opening") lastTimedOutAction = "";
        if (stableLimitTutup == HIGH && lastTimedOutAction != "closing") {
          Serial.println("[AUTO] Hujan atau Gelap stabil! Menutup atap...");
          targetRoofAction = "closing";
          waktuMulaiMotor = millis();
        }
      } else {
        // Kondisi Kering (HIGH) DAN Terang (LOW) -> Atap Membuka
        if (lastTimedOutAction == "closing") lastTimedOutAction = "";
        if (stableLimitBuka == HIGH && lastTimedOutAction != "opening") {
          Serial.println("[AUTO] Kering & Terang stabil! Membuka atap...");
          targetRoofAction = "opening";
          waktuMulaiMotor = millis();
        }
      }
    }
  }

  // 4. Pengiriman berkala Telemetri Sensor & Heartbeat
  unsigned long currentMillis = millis();
  if (currentMillis - lastTelemetryTime >= TELEMETRY_INTERVAL) {
    lastTelemetryTime = currentMillis;
    sendTelemetry();
  }

  if (currentMillis - lastHeartbeatTime >= HEARTBEAT_INTERVAL) {
    lastHeartbeatTime = currentMillis;
    sendHeartbeat();
  }
}
