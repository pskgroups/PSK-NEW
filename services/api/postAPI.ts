import { AuthTokens, LoginResponse } from '../../types';
import { sessionManager } from '../../utils/sessionManager';
import { getTokens, isTokenExpired } from '../../utils/storage';
import { ENDPOINTS } from './endpoints';

/**
 * Login API - Authenticates user and returns session data
 */
// export const loginApi = async (username: string, password: string): Promise<LoginResponse | null> => {
//   try {
//     const response: Response = await fetch(
//       `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.LOGIN}`,
//       {
//         method: 'POST',
//         body: JSON.stringify({ username, password }),
//         headers: {
//           'Content-Type': 'application/json',
//         },
//       }
//     );

//     if (!response.ok) {
//       const text = await response.text();
//       throw new Error(`HTTP ${response.status} - ${text}`);
//     }

//     const data: LoginResponse = await response.json();
//     // console.log('loginApi response:', data);
//     return data;
//   } catch (error) {
//     // console.error('loginApi error:', error);
//     return null;
//   }
// };


export const loginApi = async (
  username: string,
  password: string,
  options?: { pushToken?: string; platform?: string }
): Promise<LoginResponse | null> => {
  try {
    const response: Response = await fetch(
      `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.LOGIN}`,
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
        headers: {
          'Content-Type': 'application/json',
          ...(options?.pushToken && { 'X-Device-Token': options.pushToken }),
          ...(options?.platform && { 'X-Platform': options.platform }),
        },
      }
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data: LoginResponse = await response.json();
    return data;
  } catch (error) {
    return null;
  }
};

export const logoutApi = async (
  token: string,
  userid: string
): Promise<any | null> => {
  try {
    const response: Response = await fetch(
      `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.LOGOUT}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          userid,
        }),
      }
    );

    console.log('LOGOUT STATUS 👉', response.status);

    const text = await response.text();

    console.log('LOGOUT RAW RESPONSE 👉', text);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    // ✅ Return plain text response
    return text;

  } catch (error) {
    console.error('LOGOUT API ERROR', error);
    return null;
  }
};

export const userAccessApi = async (email: string) => {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) {
      throw new Error('No valid access token found. Please login again.');
    }
    const response: Response = await fetch(
      `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.USER_ACCESS(email)}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },

      }
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    // console.log('userAccessApi response:', data);
    // console.log('userAccessApi response:', response);
    return data;
  } catch (error) {
    // console.error('loginApi error:', error);
    console.log(error);
    return null;
  }
};


/**
 * Convert login response to AuthTokens format for storage
 */
export const convertLoginResponseToTokens = (loginResponse: LoginResponse): AuthTokens => {
  const expiresInMs = parseInt(loginResponse.expire_in, 10);
  const expiresAt = Date.now() + expiresInMs;

  return {
    accessToken: loginResponse.access_token,
    tokenType: loginResponse.token_type,
    issuedAt: loginResponse.issued_at,
    expiresIn: loginResponse.expire_in,
    expiresAt,
    userId: loginResponse.userid,
    userInfo: {
      firstname: loginResponse.firstname,
      lastname: loginResponse.lastname,
      mailid: loginResponse.mailid,
    },
  };
};

/**
 * Get valid access token from storage
 */
export const getAccessToken = async (): Promise<string | null> => {
  try {
    const tokens = await getTokens();
    if (!tokens) {
      return null;
    }

    // Check if token is expired
    if (isTokenExpired(tokens.expiresAt)) {
      console.warn('Token has expired');
      // Trigger automatic logout
      await sessionManager.triggerLogout();
      return null;
    }

    return tokens.accessToken;
  } catch (error) {
    console.error('Error getting access token:', error);
    // Trigger logout on error
    await sessionManager.triggerLogout();
    return null;
  }
};

/**
 * Generic POST API function with automatic token management
 */
export const followupAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.TASK_FOLLOWUP_STATUS_UPDATE}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('followupAPI error:', error);
    console.log('API Endpoint:', endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.TASK_FOLLOWUP_STATUS_UPDATE}`);
    console.log('Request body:', JSON.stringify(body));
    return null;
  }
};

export const escalationAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.ESCALATION_MD}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    console.log('API Endpoint:', apiEndpoint);
    console.log('URL:', `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.ESCALATION_MD}`);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const adhocTaskAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.ADHOC_TASK_CREATE}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const hindranceTaskAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.HINDRA_TASK_CREATE}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const updateHindranceTaskAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.HINDRA_TASK_UPDATE}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const docuploadAPI = async (
  fileUri: string,
  fileName: string,
  username: string,
  eformid: string,
  endpoint?: string
): Promise<{ fileId: string; fileName: string } | null> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.DOCUMENT_UPLOAD}`;

    // Create Headers
    const myHeaders = new Headers();
    myHeaders.append('Authorization', `Bearer ${accessToken}`);

    // Create FormData
    const formData = new FormData();

    // Get file extension from fileName to determine MIME type
    const fileExtension = fileName.split('.').pop()?.toLowerCase() || 'jpg';
    const mimeType = fileExtension === 'jpg' || fileExtension === 'jpeg'
      ? 'image/jpeg'
      : fileExtension === 'png'
        ? 'image/png'
        : fileExtension === 'mp4'
          ? 'video/mp4'
          : fileExtension === 'pdf'
            ? 'application/pdf'
            : 'application/octet-stream';

    // Append file - React Native FormData format
    formData.append('file', {
      uri: fileUri,
      type: mimeType,
      name: fileName,
    } as any);

    formData.append('eformid', eformid);
    formData.append('username', username);

    const requestOptions = {
      method: 'POST',
      headers: myHeaders,
      body: formData,
      redirect: 'follow' as RequestRedirect,
    };

    const response: Response = await fetch(apiEndpoint, requestOptions);

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const responseText = await response.text();
    console.log('File upload API Response:', responseText);

    // Try to parse as JSON
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error('Failed to parse response as JSON:', e);
      return null;
    }

    // Return fileId and fileName from response
    if (data && data.fileId && data.fileName) {
      return {
        fileId: data.fileId,
        fileName: data.fileName,
      };
    }

    return null;
  } catch (error) {
    console.error('Document upload API error:', error);
    return null;
  }
};

/** Grid/Mongo file view API expects a 24-char hex ObjectId; numeric IDs (e.g. from ERP) are not valid. */
export function isDocumentViewIdValid(documentId: string | null | undefined): boolean {
  const id = documentId != null ? String(documentId).trim() : '';
  if (!id || id === '0') return false;
  return /^[a-fA-F0-9]{24}$/.test(id);
}

export const viewdocumentAPI = async (documentId: string, endpoint?: string): Promise<Blob | null> => {
  try {
    // console.log('documentId', documentId);
    const id = documentId;
    // console.log('id', id);
    // console.log('isDocumentViewIdValid(id)', isDocumentViewIdValid(id));
    // if (!isDocumentViewIdValid(id)) {
    //   console.log('isDocumentViewIdValid(id) is false');
    //   return null;
    // }

    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.DOCUMENT_VIEW(id)}`;

    // Create Headers object
    const myHeaders = new Headers();
    myHeaders.append('Authorization', `Bearer ${accessToken}`);

    const requestOptions: RequestInit = {
      method: 'GET',
      headers: myHeaders
    };

    const response: Response = await fetch(apiEndpoint, requestOptions);

    console.log('API Response Status:', response.status);
    console.log('API Endpoint:', apiEndpoint);
    // console.log('Content-Type:', response.headers.get('content-type'));

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    // API returns the actual file (blob/binary data), not JSON
    const blob = await response.blob();
    // console.log('Document ID:', id);
    // console.log('Blob size:', blob.size, 'bytes');
    // console.log('Blob type:', blob.type);

    return blob;
  } catch (error) {
    console.error('viewdocumentAPI error:', error);
    console.log('Document ID:', documentId);
    return null;
  }
};

export const documentdownloadAPI = async (documentId: string, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.DOCUMENT_DOWNLOAD(documentId)}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Document ID:', documentId);
    return data;
  } catch (error) {
    console.error('documentdownloadAPI error:', error);
    console.log('Document ID:', documentId);
    return null;
  }
};

export const markAsReadNotificationAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.MOBILE_NOTIFICATION_READ_STATUS_UPDATE}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};


export const inventoryQCNewEntryAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.QUALITY_INSPECTION_ENTRY}`;

    console.log("apiEndpoint", apiEndpoint);


    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('inventoryQCNewEntryAPI error:', error);
    console.log('API Endpoint:', endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.QUALITY_INSPECTION_ENTRY}`);
    console.log('Request body:', JSON.stringify(body));
    return null;
  }

};

export const deleteNotificationAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.MOBILE_NOTIFICATION_DELETE}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const DirectPurchaseNewEntryAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.DIRECT_PURCHASE_NEW_ENTRY}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const DirectPurchaseApproveAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }
    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.DIRECT_PURCHASE_APPROVE}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const text = await response.text();

    console.log('RAW API Response:', text);

    let data: any = {};

    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = text;
    }

    console.log('Parsed API Response:', data);

    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    throw error;
  }
};

/* =========================================================
   GRN API
========================================================= */

export const grnCreationAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.GRN_CREATION}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });
    console.log('grnCreationAPI Response:', response);
    console.log('Request body:', body);

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    // HTTP 200 = created. Some server responses have an empty/non-JSON body —
    // treat that as success too, otherwise a successfully created GRN would be
    // wrongly saved as an "offline entry" (and re-sent later as a duplicate).
    try {
      const data = await response.json();
      console.log('grnCreationAPI Response:', data);
      return data ?? { success: true };
    } catch {
      console.log('grnCreationAPI: 200 OK with non-JSON body — treating as success');
      return { success: true };
    }
  } catch (error) {
    console.error('grnCreationAPI error:', error);
    console.log('API Endpoint:', `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.GRN_CREATION}`);
    console.log('Request body:', JSON.stringify(body));
    return null;
  }
};

export const vahanAPI = async (id_number: string): Promise<any> => {
  try {
    const fd = new FormData();
    fd.append("apitype", "rc");
    fd.append("id_number", id_number);
    fd.append("projectname", "PSK");
    fd.append("projectId", "1660130309851");

    const apiEndpoint = `${process.env.EXPO_PUBLIC_API_VAHAN_URL}${ENDPOINTS.VAHAN_API}`;

    const response: Response = await fetch(apiEndpoint, { method: "POST", body: fd });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('🔍 [GRN] Vahan API response:', data);
    return data;
  } catch (error) {
    console.error('vahanAPI error:', error);
    console.log('🔍 [GRN] Vahan API error details:', error);
    return null;
  }
};

export const stockIssueAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.STOCK_ISSUE}`;

    console.log("Calling stockIssueAPI at:", apiEndpoint);

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('stockIssueAPI Response:', data);
    return data;
  } catch (error) {
    console.error('stockIssueAPI error:', error);
    console.log('API Endpoint:', endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.STOCK_ISSUE}`);
    console.log('Request body:', JSON.stringify(body));
    return null;
  }
};



export const vahanConsumptionTrackAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.VAHAN_CONSUMPTION_TRACK}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('API Endpoint:', `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.VAHAN_CONSUMPTION_TRACK}`);
    // console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const StockIssueRequestAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.STOCK_ISSUE_REQUEST}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};


export const GRNApproveAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }
    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.GRN_APPROVE}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const tenderNoticeAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.TENDER_NOTICE}`;

    // console.log("Calling tenderNoticeAPI at:", apiEndpoint);

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        await sessionManager.triggerLogout();
        return { success: false, message: 'Session expired. Please login again.' };
      }
      const text = await response.text();
      let errMessage = text || `Request failed (${response.status})`;
      try {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed.message === 'string') errMessage = parsed.message;
      } catch (_) {
        if (text) errMessage = text;
      }
      return { success: false, message: errMessage };
    }

    const data = await response.json();
    console.log('tenderNoticeAPI Response:', data);
    return data;
  } catch (error) {
    console.error('tenderNoticeAPI error:', error);
    const message = error instanceof Error ? error.message : 'Failed to add tender. Please try again.';
    return { success: false, message };
  }
};

export const StockIssueApprovalDetailAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }
    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.STOCK_ISSUE_APPROVAL_DETAIL_API}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const StockIssuepartialApprovalDetailAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }
    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.STOCK_ISSUE_PARTIAL_APPROVAL_DETAIL_API}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const tenderNoticeApprovalAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.TENDER_APPROVAL}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const registerPushTokenAPI = async (
  userId: string,
  expoPushToken: string,
  body: any
): Promise<any> => {
  try {
    const accessToken = await getAccessToken();

    if (!accessToken) {
      throw new Error("No valid access token found. Please login again.");
    }

    const apiEndpoint =
      `${process.env.EXPO_PUBLIC_API_BASE_URL}/dev/register-push-token`;

    console.log("Push Token API:", apiEndpoint);

    const response = await fetch(apiEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(body),

    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log("Push Token Registered:", data);

    return data;
  } catch (error) {
    console.error("registerPushTokenAPI error:", error);
    return null;
  }
};

/* =========================================================
  SITE EXPENSE 
========================================================= */
export const SiteExpenseAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.SITE_EXPENSES}`;

    console.log("SiteExpenseAPI  API:", apiEndpoint);


    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    console.log("SiteExpenseAPI  response:", response);

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};



export const SiteExpenseBudgetRequestAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.SITE_EXPENSE_BUDGET_REQUEST}`;

    console.log("SiteExpenseBudgetRequestAPI  API:", apiEndpoint);


    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    console.log("SiteExpenseBudgetRequestAPI  response:", response);

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const updateUpseRequestAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }
    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.UPDATE_UPSE_REQUEST}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const updateUpseExpBasicAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }
    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.UPDATE_UPSE_EXPBASIC}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const updateUpseExpDetAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }
    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.UPDATE_UPSE_EXPDET}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const createRCDetailAPI = async (body: any): Promise<any> => {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) {
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.CREATE_RC_DETAIL}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }
      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('createRCDetailAPI Response:', data);
    return data;
  } catch (error) {
    console.error('createRCDetailAPI error:', error);
    console.log('Request body:', JSON.stringify(body));
    return null;
  }
};

export const createVehicleHistoryAPI = async (body: any): Promise<any> => {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) {
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.CREATE_VEHICLE_HISTORY}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }
      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('createVehicleHistoryAPI Response:', data);
    return data;
  } catch (error) {
    console.error('createVehicleHistoryAPI error:', error);
    console.log('Request body:', JSON.stringify(body));
    return null;
  }
};

export const BudgetQuotationApprovalAPI = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }
    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.BUDGET_QUOTATION_APPROVAL}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};

export const PoFollowUpDetailApi = async (body: any, endpoint?: string): Promise<any> => {
  try {
    // Get access token from storage
    const accessToken = await getAccessToken();

    if (!accessToken) {
      // getAccessToken already triggers logout if token is expired
      throw new Error('No valid access token found. Please login again.');
    }

    const apiEndpoint = endpoint || `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.PO_FOLLOW_UP_DETAIL}`;

    const response: Response = await fetch(apiEndpoint, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      // Handle 401 Unauthorized - token might be expired
      if (response.status === 401) {
        console.warn('Token expired or invalid. Triggering automatic logout.');
        // Trigger automatic logout
        await sessionManager.triggerLogout();
        throw new Error('Session expired. Please login again.');
      }

      const text = await response.text();
      throw new Error(`HTTP ${response.status} - ${text}`);
    }

    const data = await response.json();
    console.log('API Response:', data);
    console.log('Request body:', body);
    return data;
  } catch (error) {
    console.error('postAPI error:', error);
    console.log('Request body:', body);
    return null;
  }
};
