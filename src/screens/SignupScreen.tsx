import React, { useState } from "react";
import { View, TextInput, Button, Text } from "react-native";
import { auth } from "../../src/firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";

export default function SignupScreen() {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onCreate = async () => {
    setErr(null);
    setLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, email.trim(), pass);
      // Auth gate in App.tsx will route to Expenses
    } catch (e: any) {
      setErr(e?.message ?? "Sign up failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ padding: 24, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: "600" }}>Create account</Text>
      <TextInput
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        style={{ borderWidth: 1, borderRadius: 8, padding: 12 }}
      />
      <TextInput
        placeholder="Password"
        secureTextEntry
        value={pass}
        onChangeText={setPass}
        style={{ borderWidth: 1, borderRadius: 8, padding: 12 }}
      />
      {err ? <Text style={{ color: "red" }}>{err}</Text> : null}
      <Button title={loading ? "Creating..." : "Create"} onPress={onCreate} disabled={loading} />
    </View>
  );
}
