import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService } from '../../services/chat.service';
import { ChatMessage } from '../../models';
import { MarkdownPipe } from '../../pipes/markdown.pipe';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, MarkdownPipe],
  templateUrl: './chat.html',
  styleUrls: ['./chat.scss']
})
export class ChatComponent implements OnInit, AfterViewChecked {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;
  
  messages: ChatMessage[] = [];
  newMessage = '';
  loading = false;
  sessionId = '';
  
  private shouldScroll = false;

  constructor(
    public chatService: ChatService,
    private cdr: ChangeDetectorRef
  ) {
    console.log('🎨 ChatComponent inicializado');
  }

  ngOnInit(): void {
    console.log('🔄 ngOnInit executado');
    
    this.chatService.messages$.subscribe(messages => {
      console.log('📨 Subscription recebeu mensagens:', messages.length);
      console.log('📨 Mensagens:', messages);
      this.messages = [...messages]; // Criar nova referência
      this.shouldScroll = true;
      
      // Forçar detecção de mudanças
      this.cdr.detectChanges();
      
      console.log('✅ Component messages atualizado:', this.messages.length);
    });

    this.chatService.loading$.subscribe(loading => {
      console.log('⏳ Loading atualizado:', loading);
      this.loading = loading;
      if (loading) {
        this.shouldScroll = true;
      }
      this.cdr.detectChanges();
    });

    this.sessionId = this.chatService.getSessionId();
    console.log('🆔 Session ID:', this.sessionId);
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  sendMessage(): void {
    console.log('📤 sendMessage chamado. Mensagem:', this.newMessage);
    
    if (!this.newMessage.trim() || this.loading) {
      console.log('⚠️ Mensagem vazia ou loading ativo');
      return;
    }

    const message = this.newMessage.trim();
    this.newMessage = '';

    console.log('🚀 Enviando para service...');
    this.chatService.sendMessage(message).subscribe({
      next: (response) => {
        console.log('✅ Resposta recebida no component:', response);
        console.log('📊 Total de mensagens agora:', this.messages.length);
      },
      error: (error) => {
        console.error('❌ Erro ao enviar mensagem:', error);
        alert('Erro ao enviar mensagem. Verifique se o backend está rodando.');
      }
    });
  }

  clearHistory(): void {
    if (confirm('Deseja limpar todo o histórico de conversas?')) {
      this.chatService.clearHistory().subscribe({
        next: () => {
          this.sessionId = this.chatService.getSessionId();
          console.log('✅ Histórico limpo');
        },
        error: (error) => {
          console.error('❌ Erro ao limpar histórico:', error);
          alert('Erro ao limpar histórico.');
        }
      });
    }
  }

  private scrollToBottom(): void {
    try {
      if (this.messagesContainer) {
        this.messagesContainer.nativeElement.scrollTop = 
          this.messagesContainer.nativeElement.scrollHeight;
      }
    } catch (err) {
      console.error('Erro ao fazer scroll:', err);
    }
  }

  onKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  formatTime(date: Date): string {
    return new Date(date).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // Método para debug no console
  debugMessages(): void {
    console.log('🐛 DEBUG - Messages no component:', this.messages);
    console.log('🐛 DEBUG - Messages no service:', this.chatService.getCurrentMessages());
  }
}
