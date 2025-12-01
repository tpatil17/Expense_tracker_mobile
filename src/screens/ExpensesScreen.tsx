import React, { useState } from "react";
import { View, Text, Button, Modal, Pressable, TextInput, Alert } from "react-native";
import { auth } from "../../src/firebase";
import { addExpense, uploadReceiptAndProcess } from "../../src/firebase";
import * as ImagePicker from "expo-image-picker";
import { signOut } from "firebase/auth";

export default function ExpensesScreen() {
  const uid = auth.currentUser?.uid!;
  const [open, setOpen] = useState(false);

  // simple manual form state
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(""); // keep simple: yyyy-mm-dd
  const [merchant, setMerchant] = useState("");

  const onAddManual = async () => {
    if (!uid) return;
    const amt = Number(amount);
    if (!amt || !date) {
      Alert.alert("Missing fields", "Please provide amount and date");
      return;
    }
    await addExpense(uid, { amount: amt, date, merchant });
    Alert.alert("Added", "Expense recorded");
    setOpen(false);
    setAmount("");
    setDate("");
    setMerchant("");
  };

  const onScanReceipt = async () => {
    if (!uid) return;
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Camera permission required");
      return;
    }
    const shot = await ImagePicker.launchCameraAsync({
      allowsEditing: false,
      quality: 0.9,
    });
    if (shot.canceled || !shot.assets?.[0]?.uri) return;
    try {
      const result = await uploadReceiptAndProcess(uid, shot.assets[0].uri);
      // You can show details returned by your CF
      Alert.alert("Receipt processed", JSON.stringify(result, null, 2));
    } catch (e: any) {
      Alert.alert("Processing failed", e?.message ?? String(e));
    } finally {
      setOpen(false);
    }
  };

  return (
    <View style={{ flex: 1, padding: 24, gap: 16 }}>
      <Text style={{ fontSize: 22, fontWeight: "700" }}>Expenses</Text>

      <Button title="Add Expense" onPress={() => setOpen(true)} />
      <Button title="Log out" color="#ef4444" onPress={() => signOut(auth)} />

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: "#0006", justifyContent: "center", padding: 24 }}>
          <View style={{ backgroundColor: "white", borderRadius: 12, padding: 16, gap: 12 }}>
            <Text style={{ fontSize: 18, fontWeight: "600" }}>Add Expense</Text>

            <Pressable
              onPress={onScanReceipt}
              style={{ backgroundColor: "#4f46e5", padding: 12, borderRadius: 8 }}
            >
              <Text style={{ color: "white", textAlign: "center" }}>Use Camera (Scan receipt)</Text>
            </Pressable>

            <View style={{ height: 1, backgroundColor: "#e5e7eb", marginVertical: 8 }} />

            <Text style={{ fontWeight: "600" }}>Or enter manually</Text>
            <TextInput
              placeholder="Amount (e.g. 19.99)"
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
              style={{ borderWidth: 1, borderRadius: 8, padding: 10 }}
            />
            <TextInput
              placeholder="Date (yyyy-mm-dd)"
              value={date}
              onChangeText={setDate}
              style={{ borderWidth: 1, borderRadius: 8, padding: 10 }}
            />
            <TextInput
              placeholder="Merchant (optional)"
              value={merchant}
              onChangeText={setMerchant}
              style={{ borderWidth: 1, borderRadius: 8, padding: 10 }}
            />

            <View style={{ flexDirection: "row", gap: 8 }}>
              <Pressable
                onPress={onAddManual}
                style={{ flex: 1, backgroundColor: "#16a34a", padding: 12, borderRadius: 8 }}
              >
                <Text style={{ color: "white", textAlign: "center" }}>Save</Text>
              </Pressable>
              <Pressable
                onPress={() => setOpen(false)}
                style={{ flex: 1, backgroundColor: "#9ca3af", padding: 12, borderRadius: 8 }}
              >
                <Text style={{ color: "white", textAlign: "center" }}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

