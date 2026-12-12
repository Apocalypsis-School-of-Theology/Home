(() => {
const entries = [
    ['Abraham','The patriarch with whom God established a covenant and promised descendants and blessing (Genesis 12–17).'],
    ['Apostle','A person sent with a commission; in the New Testament especially Jesus’ commissioned representatives.'],
    ['Ark of the Covenant','The sacred chest associated with the covenant, containing the testimony and symbolizing God’s presence among Israel.'],
    ['Atonement','Reconciliation or the dealing with sin so that fellowship with God may be restored.'],
    ['Baptism','A Christian rite using water, associated with repentance, faith, identification with Christ, and entry into the community of believers.'],
    ['Beatitudes','The blessings spoken by Jesus at the beginning of the Sermon on the Mount (Matthew 5:3–12).'],
    ['Canaan','The land promised to Abraham’s descendants and later occupied by the Israelites.'],
    ['Covenant','A solemn binding relationship or agreement; biblical covenants express God’s commitments and expectations.'],
    ['Disciple','A learner or follower; in the Gospels, one who follows Jesus and learns from him.'],
    ['Eden','The garden in the Genesis creation account where the first humans lived (Genesis 2–3).'],
    ['Elder','A recognized leader in a community; elders served leadership roles in Israel and the early church.'],
    ['Exodus','Israel’s deliverance from slavery in Egypt, and the biblical book that records this foundational event.'],
    ['Faith','Trust, reliance, or faithfulness; in Scripture often trust in God and his promises.'],
    ['Fasting','Voluntary abstinence from food, commonly associated with prayer, repentance, mourning, or seeking God.'],
    ['Gentiles','People or nations who are not Jewish.'],
    ['Gospel','Good news; in Christian usage the message of God’s saving work through Jesus Christ, and the four New Testament accounts of his life and ministry.'],
    ['Grace','God’s generous favour and kindness, especially when not earned or deserved.'],
    ['Holy Spirit','The Spirit of God, active in creation, empowering, guiding, and transforming God’s people.'],
    ['Hosanna','An expression meaning “save, please,” used as a shout of praise and appeal.'],
    ['Incarnation','The Christian teaching that the Son of God took on human nature in Jesus Christ.'],
    ['Jerusalem','A central city in biblical history, associated with David, the temple, and the events of Jesus’ final days.'],
    ['Justification','The act of being declared or regarded as righteous before God; explained especially in Paul’s letters.'],
    ['Kingdom of God','God’s reign and rule; a central theme in Jesus’ teaching.'],
    ['Messiah','The anointed one; the title became central to Jewish hope and Christian confession about Jesus.'],
    ['Mercy','Compassion shown toward those in need or distress; often describing God’s compassionate action.'],
    ['Manna','The food God provided for Israel during the wilderness journey (Exodus 16).'],
    ['New Covenant','The promised covenant associated with forgiveness and a renewed relationship with God (Jeremiah 31:31–34; Luke 22:20).'],
    ['Parable','A short story or comparison used to communicate a moral or spiritual truth.'],
    ['Passover','The Jewish festival remembering Israel’s deliverance from Egypt (Exodus 12).'],
    ['Pentecost','The festival occurring fifty days after Passover; in Acts 2, the day the Holy Spirit came upon Jesus’ followers.'],
    ['Pharisees','A Jewish movement in the Second Temple period known for careful attention to the Law and ancestral traditions.'],
    ['Prophet','A person called to speak a message from God, often confronting injustice and calling people to faithfulness.'],
    ['Redemption','Deliverance or release, often by the payment of a price; used for God’s saving action.'],
    ['Repentance','A change of mind and direction involving turning away from sin and turning toward God.'],
    ['Righteousness','The quality of being right or just; in Scripture it can describe God’s character and faithful living.'],
    ['Sabbath','The seventh day set apart for rest and worship in the biblical tradition.'],
    ['Salvation','Deliverance from danger, sin, and death; in Christian teaching, God’s saving work through Christ.'],
    ['Sanctification','Being set apart for God and growing in holiness.'],
    ['Sin','Actions, attitudes, or conditions contrary to God’s will and character.'],
    ['Synagogue','A Jewish gathering place for prayer, Scripture reading, and teaching.'],
    ['Tabernacle','The portable sanctuary used by Israel during the wilderness period.'],
    ['Temple','The central sanctuary in Jerusalem associated with Israel’s worship.'],
    ['Testament','A term used for a covenant; also used in the names Old Testament and New Testament.'],
    ['Trinity','The Christian doctrine that the one God exists eternally as Father, Son, and Holy Spirit.'],
    ['Wisdom','Skill in living rightly according to God’s instruction; a major theme in biblical wisdom literature.'],
    ['Zion','A name associated with Jerusalem and, in various biblical contexts, God’s dwelling and people.']
  ];
  const input=document.getElementById('dictionary-search');
  const output=document.getElementById('dictionary-results');
  const status=document.getElementById('dictionary-status');
  if(!input||!output)return;
  function render(){
    const q=input.value.trim().toLowerCase();
    const hits=entries.filter(([term,definition])=>(term+' '+definition).toLowerCase().includes(q));
    output.replaceChildren();
    if(!hits.length){const p=document.createElement('p');p.textContent='No matching entry found. Try another term or spelling.';output.appendChild(p);}
    hits.forEach(([term,definition])=>{const article=document.createElement('article');article.className='result-item';const h=document.createElement('strong');h.textContent=term;const p=document.createElement('p');p.textContent=definition;article.append(h,p);output.appendChild(article);});
    if(status)status.textContent='Showing '+hits.length+' of '+entries.length+' introductory dictionary entries.';
  }
  input.addEventListener('input',render);render();
})();
