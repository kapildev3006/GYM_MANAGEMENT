import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:socket_io_client/socket_io_client.dart' as IO;
import 'package:flutter/foundation.dart';

class SocketService {
  static final SocketService _instance = SocketService._internal();
  factory SocketService() => _instance;
  SocketService._internal();

  IO.Socket? _socket;

  // Callbacks
  Function(Map<String, dynamic>)? onNewSupportMessage;
  Function(Map<String, dynamic>)? onAttendanceUpdated;
  Function(dynamic)? onNewNotification;

  Future<void> initSocket(String userId) async {
    if (_socket != null && _socket!.connected) return;

    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('auth_token');
    if (token == null || token.isEmpty) {
      debugPrint('Skipping socket connection: missing auth token');
      return;
    }

    final rawApiUrl = dotenv.env['API_URL'] ?? 'http://localhost:5000';
    final parsedUri = Uri.tryParse(rawApiUrl);
    final socketUrl = (parsedUri != null && parsedUri.hasScheme && parsedUri.host.isNotEmpty)
        ? '${parsedUri.scheme}://${parsedUri.host}${parsedUri.hasPort ? ':${parsedUri.port}' : ''}'
        : 'http://localhost:5000';

    _socket = IO.io(socketUrl, <String, dynamic>{
      'transports': ['websocket'],
      'autoConnect': false,
      'auth': <String, dynamic>{'token': token},
    });

    _socket!.connect();

    _socket!.onConnect((_) {
      debugPrint('User App Socket connected');
      // Join personal room for messages
      _socket!.emit('join', userId);
    });

    _socket!.on('new_member_support_message', (data) {
      debugPrint('Received new_member_support_message event: $data');
      if (onNewSupportMessage != null) {
        onNewSupportMessage!(data);
      }
    });

    _socket!.on('attendance_updated', (data) {
      debugPrint('Received attendance_updated event: $data');
      if (onAttendanceUpdated != null) {
        onAttendanceUpdated!(data);
      }
    });

    _socket!.on('new_notification', (data) {
      debugPrint('Received new_notification event: $data');
      if (onNewNotification != null) {
        onNewNotification!(data);
      }
    });

    _socket!.onDisconnect((_) => debugPrint('User App Socket disconnected'));
  }

  void disconnect() {
    if (_socket != null) {
      _socket!.disconnect();
      _socket = null;
    }
  }
}
