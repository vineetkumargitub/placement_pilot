import api, { clearAuthToken, saveAuthToken } from "../../../lib/api"

export async function register({ username, email, password }) {
    try {
        const response = await api.post('/api/auth/register', { username, email, password });
        saveAuthToken(response.data.token)
        return response.data
    }
    catch (error) {
        console.error('Error registering user:', error);
        throw error;
    }
}

export async function login({ email, password }) {
    try {
        const response = await api.post('/api/auth/login', { email, password })
        saveAuthToken(response.data.token)
        return response.data
    }
      catch (err) {
       console.error(err)
       throw err
   }
}

export async function logout() {
    try {
        const response = await api.get('/api/auth/logout') 
        clearAuthToken()
        return response.data
    }
    catch (err) {
        console.log(err)
        throw err
    }
}

export async function getMe() {
    try {
        const response = await api.get('/api/auth/get-me')
        return response.data
    }
    catch (err) {
        console.log(err)
        throw err
    }
}
