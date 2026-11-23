import { Amplify } from 'aws-amplify'
import {
  confirmSignUp,
  fetchAuthSession,
  signIn,
  signOut,
  signUp,
} from 'aws-amplify/auth'

const userPoolId = import.meta.env.VITE_USER_POOL_ID
const userPoolClientId = import.meta.env.VITE_USER_POOL_CLIENT_ID
const authConfigured = Boolean(userPoolId && userPoolClientId)

if (authConfigured) {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId,
        userPoolClientId,
      },
    },
  })
}

function requireAuthConfig() {
  if (!authConfigured) {
    throw new Error(
      'Sign-in is not configured. Set VITE_USER_POOL_ID and VITE_USER_POOL_CLIENT_ID in .env.local.',
    )
  }
}

export async function register(email, password) {
  requireAuthConfig()
  return signUp({
    username: email,
    password,
    options: {
      userAttributes: { email },
    },
  })
}

export async function confirm(email, code) {
  requireAuthConfig()
  return confirmSignUp({
    username: email,
    confirmationCode: code,
  })
}

export async function login(email, password) {
  requireAuthConfig()
  return signIn({
    username: email,
    password,
  })
}

export async function logout() {
  requireAuthConfig()
  return signOut()
}

export async function idToken() {
  requireAuthConfig()
  return (await fetchAuthSession()).tokens?.idToken?.toString()
}
