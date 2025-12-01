import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { listenAuth } from "./src/firebase";
import { ActivityIndicator } from "react-native";
import LoginScreen from "./src/screens/LoginScreen";
import SignupScreen from "./src/screens/SignupScreen";
import ExpensesScreen from "./src/screens/ExpensesScreen";

export type RootStackParamList = {
  Login: undefined;
  Signup: undefined;
  Expenses: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    const unsub = listenAuth((u) => {
      setAuthed(!!u);
      setReady(true);
    });
    return unsub;
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {!authed ? (
          <>
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ title: "Login" }}
            />
            <Stack.Screen
              name="Signup"
              component={SignupScreen}
              options={{ title: "Create account" }}
            />
          </>
        ) : (
          <Stack.Screen
            name="Expenses"
            component={ExpensesScreen}
            options={{ title: "Expenses" }}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
